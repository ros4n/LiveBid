import logging

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

logger = logging.getLogger(__name__)


def auction_group(auction_id):
    return f"auction_{auction_id}"


def bid_event(auction_id, bidder_id, bidder_name, amount, current_highest_bid):
    """Channel-layer event telling an auction room about an accepted bid."""
    return {
        "type": "broadcast_bid",
        "payload": {
            "type": "bid_update",
            "auction_id": auction_id,
            "bidder_id": bidder_id,
            "bidder_name": bidder_name,
            "username": bidder_name,
            "amount": float(amount),
            "current_highest_bid": float(current_highest_bid),
        },
    }


def broadcast_bid(auction_id, *args):
    """Announce a bid placed over REST. The bid is already committed, so a
    broadcast failure is logged rather than reported as a failed bid."""
    try:
        async_to_sync(get_channel_layer().group_send)(
            auction_group(auction_id), bid_event(auction_id, *args)
        )
    except Exception:
        logger.exception("Could not broadcast bid for auction %s", auction_id)
