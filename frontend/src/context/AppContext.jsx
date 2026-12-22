import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "./AuthContext";
import { getNotifications } from "../api/auth";

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const { user, setUser } = useContext(AuthContext);
    const [selectedCategory, setSelectedCategory] = useState(0);
    const [liveFilter, setLiveFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [userBid, setUserBid] = useState('');
    const [notifications, setNotifications] = useState([]);
    const [wonItems, setWonItems] = useState([]);
    const [myItems, setMyItems] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const pollRef = useRef(null);
    const lastCheckedRef = useRef(null);
    const [auctionCache, setAuctionCache] = useState({ active: [], ended: [] });
    const updateActiveCache = (list) => setAuctionCache((prev) => ({ ...prev, active: list }));
    const updateEndedCache  = (list) => setAuctionCache((prev) => ({ ...prev, ended:  list }));
   

    const unreadCount = notifications.filter(n => !n.read).length;

    useEffect(() => {
        if (!user?.id) return;

        const storageKey = `notif_last_checked_${user.id}`;
        const initialSince = localStorage.getItem(storageKey);
        lastCheckedRef.current = initialSince ? new Date(initialSince) : null;

        const fetchNotifications = async () => {
            // Overlap the windows slightly so nothing created mid-request is
            // skipped; repeats are dropped by id below.
            const checkedAt = new Date(Date.now() - 10_000);
            try {
                const since = lastCheckedRef.current ? lastCheckedRef.current.toISOString() : null;
                const res = await getNotifications(user.id, since);
                const list = Array.isArray(res.data) ? res.data : [];
                if (list.length) {
                    setNotifications((prev) => {
                        const existing = new Set(prev.map((n) => n.id));
                        const incoming = list
                            .filter((n) => !existing.has(n.id))
                            .filter((n) => {
                                const isOutbid =
                                    n.type === 'outbid' ||
                                    n.notification_type === 'outbid' ||
                                    (typeof n.message === 'string' &&
                                        /outbid|you('ve| have) been outbid/i.test(n.message));
                                const userIsSeller =
                                    (n.seller_id && String(n.seller_id) === String(user.id)) ||
                                    (n.auction_seller_id && String(n.auction_seller_id) === String(user.id));
                                return !(isOutbid && userIsSeller);
                            });
                        return [...incoming, ...prev];
                    });
                }
                lastCheckedRef.current = checkedAt;
                localStorage.setItem(storageKey, checkedAt.toISOString());
            } catch (err) {
                // Other failures are retried on the next tick
                if (err.response?.status === 401) setUser(null);
            }
        };

        fetchNotifications();
        pollRef.current = setInterval(fetchNotifications, 3000);

        return () => {
            if (pollRef.current) {
                clearInterval(pollRef.current);
                pollRef.current = null;
            }
            setNotifications([]);
        };
    }, [user?.id, setUser]);

    return (
        <AppContext.Provider value={{
            selectedCategory, setSelectedCategory,
            liveFilter, setLiveFilter,
            searchQuery, setSearchQuery,
            selectedItem, setSelectedItem,
            userBid, setUserBid,
            notifications, setNotifications,
            wonItems, setWonItems,
            myItems, setMyItems,
            showNotifications, setShowNotifications,
            unreadCount,
            auctionCache,
            updateActiveCache,
            updateEndedCache,
        }}>
            {children}
        </AppContext.Provider>
    );
};