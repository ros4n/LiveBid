from datetime import timedelta
from unittest.mock import patch

from asgiref.sync import sync_to_async
from channels.routing import URLRouter
from channels.testing import WebsocketCommunicator
from django.db import connection
from django.test import TransactionTestCase, override_settings
from django.utils import timezone
from sqlalchemy import create_engine, select, update
from sqlalchemy.pool import NullPool

from core_db import auction_ops, bid_ops, reports, seed, user_ops, watchlist_ops
from core_db.schemas import auctions, metadata

from .routing import websocket_urlpatterns


@override_settings(ADMIN_EMAILS=["admin@example.com"], ADMIN_USER_IDS=[], CRON_SECRET="cron")
class AuctionTests(TransactionTestCase):
    """
    The business tables are reached through core_db's own SQLAlchemy engine,
    which points at DATABASE_URL. Every test swaps it for one bound to Django's
    throwaway test database so real data is never touched.
    """

    def setUp(self):
        db = connection.settings_dict
        assert db["NAME"].startswith("test_")
        self.engine = create_engine(
            "postgresql+psycopg2://",
            poolclass=NullPool,
            connect_args={
                "dbname": db["NAME"], "user": db["USER"], "password": db["PASSWORD"],
                "host": db["HOST"], "port": db["PORT"] or 5432, **db.get("OPTIONS", {}),
            },
        )
        for module in (auction_ops, bid_ops, reports, seed, user_ops, watchlist_ops):
            patcher = patch.object(module, "engine", self.engine)
            patcher.start()
            self.addCleanup(patcher.stop)

        metadata.drop_all(self.engine)
        metadata.create_all(self.engine)
        self.addCleanup(metadata.drop_all, self.engine)
        seed.seed_categories()

        self.seller = user_ops.register_user("seller", "seller@example.com", "pw", 5000)
        self.alice = user_ops.register_user("alice", "alice@example.com", "pw", 5000)
        self.bob = user_ops.register_user("bob", "bob@example.com", "pw", 5000)

    # helpers

    def login(self, name):
        response = self.client.post(
            "/api/login/", {"email": f"{name}@example.com", "password": "pw"}, "application/json"
        )
        self.assertEqual(response.status_code, 200)

    def lot(self, price=100):
        now = timezone.now()
        lot_id = auction_ops.create_auction(
            self.seller, "Lot", "A lot", 1, price, now + timedelta(hours=1), now - timedelta(minutes=1)
        )
        auction_ops.register_user_for_auction(self.alice, lot_id)
        auction_ops.register_user_for_auction(self.bob, lot_id)
        return lot_id

    def end(self, lot_id):
        with self.engine.begin() as conn:
            conn.execute(
                update(auctions).where(auctions.c.id == lot_id).values(end_time=timezone.now() - timedelta(seconds=1))
            )

    def create(self, **overrides):
        payload = {
            "title": "Lot", "description": "A lot", "category_id": 1, "starting_price": 100,
            "end_time": (timezone.now() + timedelta(hours=1)).isoformat(), **overrides,
        }
        return self.client.post("/api/create-auction/", payload, "application/json")

    # listing

    def test_create_returns_id_of_new_lot(self):
        self.login("seller")
        response = self.create()
        self.assertEqual(response.status_code, 201)
        detail = self.client.get(f"/api/auctions/{response.json()['id']}/").json()
        self.assertEqual(detail["category_name"], "Electronics")

    def test_create_rejects_bad_input(self):
        self.login("seller")
        past = (timezone.now() - timedelta(minutes=5)).isoformat()
        cases = [
            {"title": "x" * 256}, {"description": "x" * 501}, {"title": 5}, {"category_id": 99},
            {"starting_price": "NaN"}, {"starting_price": "1e15"}, {"starting_price": "1.001"},
            {"start_time": (timezone.now() - timedelta(hours=1)).isoformat(), "end_time": past},
        ]
        for case in cases:
            with self.subTest(case=str(case)[:60]):
                self.assertEqual(self.create(**case).status_code, 400)

    def test_starting_price_moves_standing_price_until_first_bid(self):
        lot_id = self.lot(100)
        self.login("seller")
        url = f"/api/my-auctions/{self.seller}/"
        response = self.client.patch(url, {"auction_id": lot_id, "starting_price": 300}, "application/json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["current_highest_bid"], "300.00")

        self.assertIn("Error", bid_ops.place_bid(self.alice, lot_id, 200))
        self.assertIn("Success", bid_ops.place_bid(self.alice, lot_id, 400))
        response = self.client.patch(url, {"auction_id": lot_id, "starting_price": 50}, "application/json")
        self.assertEqual(response.status_code, 400)

    # bidding

    def test_invalid_amounts_are_rejected(self):
        lot_id = self.lot(100)
        self.login("alice")
        for amount in (100, 0, -5, "NaN", "Infinity", "abc", "100.001"):
            with self.subTest(amount=amount):
                response = self.client.post(
                    "/api/bids/place/", {"auction_id": lot_id, "amount": amount}, "application/json"
                )
                self.assertEqual(response.status_code, 400)

    def test_balance_cannot_back_two_leading_bids(self):
        first, second = self.lot(), self.lot()
        self.assertIn("Success", bid_ops.place_bid(self.alice, first, 4000))
        self.assertIn("Insufficient", bid_ops.place_bid(self.alice, second, 1500))
        # Raising your own bid is not counted twice, and being outbid frees the money
        self.assertIn("Success", bid_ops.place_bid(self.alice, first, 4500))
        self.assertIn("Success", bid_ops.place_bid(self.bob, first, 4600))
        self.assertIn("Success", bid_ops.place_bid(self.alice, second, 1500))

    # settlement

    def test_settlement_pays_seller_once(self):
        lot_id = self.lot()
        bid_ops.place_bid(self.alice, lot_id, 1000)
        self.end(lot_id)
        self.assertIn("finished", bid_ops.place_bid(self.bob, lot_id, 2000))

        response = self.client.get("/api/keep-alive/", headers={"X-Cron-Key": "cron"})
        self.assertEqual(response.json()["closed_count"], 1)
        self.assertEqual(auction_ops.close_expired_auctions(), 0)
        self.assertEqual(user_ops.get_user_balance(self.alice), 4000)
        self.assertEqual(user_ops.get_user_balance(self.seller), 6000)

    def test_settlement_skips_lots_another_run_has_locked(self):
        lot_id = self.lot()
        bid_ops.place_bid(self.alice, lot_id, 1000)
        self.end(lot_id)
        with self.engine.begin() as conn:
            conn.execute(select(auctions).where(auctions.c.id == lot_id).with_for_update())
            self.assertEqual(auction_ops.close_expired_auctions(), 0)
        self.assertEqual(auction_ops.close_expired_auctions(), 1)

    # misc

    def test_notifications_accept_naive_since_and_reject_garbage(self):
        self.login("alice")
        url = f"/api/notifications/{self.alice}/"
        self.assertEqual(self.client.get(url, {"since": "2026-01-01T00:00:00"}).status_code, 200)
        self.assertEqual(self.client.get(url, {"since": "yesterday"}).status_code, 400)

    def test_login_with_missing_fields_is_unauthorized(self):
        self.assertEqual(self.client.post("/api/login/", {}, "application/json").status_code, 401)

    async def test_rest_bid_reaches_watchers_even_with_a_stale_cookie(self):
        lot_id = await sync_to_async(self.lot)()
        socket = WebsocketCommunicator(
            URLRouter(websocket_urlpatterns),
            f"/ws/auctions/{lot_id}/",
            headers=[(b"cookie", b"access_token=expired")],
        )
        connected, _ = await socket.connect()
        self.assertTrue(connected)
        self.assertEqual((await socket.receive_json_from())["type"], "auction_state")

        await self.async_client.post(
            "/api/login/", {"email": "alice@example.com", "password": "pw"}, "application/json"
        )
        response = await self.async_client.post(
            "/api/bids/place/", {"auction_id": lot_id, "amount": 250}, "application/json"
        )
        self.assertEqual(response.status_code, 201)
        event = await socket.receive_json_from()
        self.assertEqual((event["type"], event["bidder_name"], event["amount"]), ("bid_update", "alice", 250.0))
        await socket.disconnect()
