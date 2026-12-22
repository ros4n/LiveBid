from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework import exceptions
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.authentication import JWTAuthentication

from core_db.auction_ops import get_auction_by_id, is_user_registered_for_auction
from core_db.bid_ops import place_bid
from .authenticate import SQLAlchemyJWTAuthentication
from .live import auction_group, bid_event


class AuctionBidConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.auction_id = int(self.scope['url_route']['kwargs']['auction_id'])
        self.group_name = auction_group(self.auction_id)
        self.user = None
        self.can_bid = False

        # Cookie only — a token in the query string would leak into server
        # and proxy access logs, and the frontend never sends one that way.
        token = self._get_token_from_cookies()

        if token:
            try:
                self.user = await self._get_user_from_token(token)
            except (exceptions.AuthenticationFailed, InvalidToken):
                # Rooms are public to watch, so an expired session is treated
                # as a spectator instead of being refused the connection.
                self.user = None

        if self.user:
            self.can_bid = await self._is_registered()

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        auction = await database_sync_to_async(get_auction_by_id)(self.auction_id)
        if auction:
            await self.send_json(
                {
                    "type": "auction_state",
                    "auction_id": self.auction_id,
                    "current_highest_bid": float(auction.get("current_highest_bid") or 0),
                    "starting_price": float(auction.get("starting_price") or 0),
                    "end_time": self._to_iso(auction.get("end_time")),
                }
            )

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        action = content.get("type")
        if action != "place_bid":
            await self.send_json({"type": "error", "message": "Unknown action"})
            return

        if not self.user:
            await self.send_json({"type": "error", "message": "Login required to place bids"})
            return

        # Registration may have happened after this socket was opened
        if not self.can_bid:
            self.can_bid = await self._is_registered()

        if not self.can_bid:
            await self.send_json({"type": "error", "message": "Register for this auction to place bids"})
            return

        amount = content.get("amount")
        if amount is None:
            await self.send_json({"type": "error", "message": "Missing amount"})
            return
        
        # Validate amount is a positive number
        try:
            amount = float(amount)
            if amount <= 0:
                await self.send_json({"type": "error", "message": "Bid amount must be positive"})
                return
        except (ValueError, TypeError):
            await self.send_json({"type": "error", "message": "Invalid bid amount format"})
            return

        result = await database_sync_to_async(place_bid)(
            self.user.id,
            self.auction_id,
            amount,
        )

        if result.startswith("Success"):
            auction = await database_sync_to_async(get_auction_by_id)(self.auction_id)
            await self.channel_layer.group_send(
                self.group_name,
                bid_event(
                    self.auction_id,
                    self.user.id,
                    self._resolve_username(),
                    amount,
                    auction["current_highest_bid"] if auction else amount,
                ),
            )
        else:
            # Send error with current auction state so client can correct UI
            auction = await database_sync_to_async(get_auction_by_id)(self.auction_id)
            await self.send_json({
                "type": "error", 
                "message": result,
                "current_highest_bid": float(auction.get("current_highest_bid") or 0) if auction else 0
            })

    async def broadcast_bid(self, event):
        await self.send_json(event["payload"])

    async def _is_registered(self):
        return await database_sync_to_async(is_user_registered_for_auction)(
            self.user.id,
            self.auction_id,
        )

    def _get_token_from_cookies(self):
        headers = dict(self.scope.get("headers", []))
        cookie_header = headers.get(b"cookie", b"").decode()
        if not cookie_header:
            return None

        cookies = {}
        for chunk in cookie_header.split(";"):
            if "=" not in chunk:
                continue
            key, value = chunk.strip().split("=", 1)
            cookies[key] = value

        return cookies.get("access_token")

    @database_sync_to_async
    def _get_user_from_token(self, token):
        jwt_auth = JWTAuthentication()
        validated_token = jwt_auth.get_validated_token(token)
        return SQLAlchemyJWTAuthentication().get_user(validated_token)

    def _to_iso(self, value):
        return value.isoformat() if value else None

    def _resolve_username(self):
        if getattr(self.user, "name", None):
            return self.user.name
        if getattr(self.user, "email", None):
            return self.user.email.split("@")[0]
        return f"Bidder #{self.user.id}"
