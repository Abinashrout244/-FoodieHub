import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useTransform,
  useDragControls,
} from "framer-motion";
import {
  FiSearch,
  FiX,
  FiStar,
  FiClock,
  FiTruck,
  FiArrowLeft,
  FiMapPin,
  FiTag,
  FiPlus,
  FiMinus,
  FiChevronDown,
  FiShoppingBag,
} from "react-icons/fi";
import {
  staggerContainer,
  staggerItem,
  pageTransition,
} from "../animations/motionVariants";
import { useAppContext } from "../context/AppContext";
import { restaurantAPI } from "../services/api";
import dummyRestaurants from "../utils/dummyRestaurants";

const slug = (s) =>
  `cat-${String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
const hideScrollbar = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

// ─── Veg / Non-veg dot ────────────────────────────────────────────
const VegDot = ({ isVeg, size = "sm" }) => {
  const dim = size === "lg" ? "w-5 h-5" : "w-4 h-4";
  const dot = size === "lg" ? "w-2.5 h-2.5" : "w-2 h-2";
  return (
    <span
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      className={`${dim} rounded-[4px] border-2 flex items-center justify-center shrink-0 bg-black/30 ${isVeg ? "border-green-500" : "border-red-500"}`}
    >
      <span
        className={`${dot} rounded-full ${isVeg ? "bg-green-500" : "bg-red-500"}`}
      />
    </span>
  );
};

// ─── Quantity stepper ─────────────────────────────────────────────
const Stepper = ({ qty, onAdd, onRemove, size = "md" }) => {
  const b = size === "lg" ? "w-11 h-12" : "w-8 h-8";
  return (
    <div className="flex items-center overflow-hidden rounded-xl bg-primary text-white shadow-lg shadow-primary/30">
      <button
        aria-label="Remove one"
        onClick={onRemove}
        className={`${b} grid place-items-center transition hover:bg-black/15 active:scale-90`}
      >
        <FiMinus size={size === "lg" ? 16 : 14} />
      </button>
      <motion.span
        key={qty}
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`text-center font-bold tabular-nums ${size === "lg" ? "min-w-8 text-base" : "min-w-6 text-sm"}`}
      >
        {qty}
      </motion.span>
      <button
        aria-label="Add one"
        onClick={onAdd}
        className={`${b} grid place-items-center transition hover:bg-black/15 active:scale-90`}
      >
        <FiPlus size={size === "lg" ? 16 : 14} />
      </button>
    </div>
  );
};

// ─── Item Detail Modal (bottom sheet on mobile, dialog on desktop) ─
const ItemModal = ({ item, qty, disabled, onAdd, onRemove, onClose }) => {
  const [imgErr, setImgErr] = useState(false);
  const controls = useDragControls();

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-md"
      />

      <motion.div
        drag="y"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.5 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 120 || info.velocity.y > 600) onClose();
        }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 320 }}
        className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#16162a] shadow-2xl shadow-black/60 sm:max-w-lg sm:rounded-3xl"
      >
        {/* Drag handle (mobile) */}
        <div
          onPointerDown={(e) => controls.start(e)}
          className="absolute inset-x-0 top-0 z-20 flex h-9 cursor-grab touch-none justify-center pt-2.5 sm:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-white/50" />
        </div>

        <div
          className={`flex-1 overflow-y-auto overscroll-contain ${hideScrollbar}`}
        >
          {/* Image */}
          <div className="relative h-60 overflow-hidden sm:h-72">
            <motion.img
              initial={{ scale: 1.15 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              src={
                imgErr
                  ? "https://placehold.co/600x400/1a1a2e/ff6b35?text=🍽️"
                  : item.image
              }
              alt={item.name}
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#16162a] via-[#16162a]/10 to-black/30" />

            <button
              aria-label="Close"
              onClick={onClose}
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-md transition hover:bg-primary active:scale-90"
            >
              <FiX size={17} />
            </button>

            <div className="absolute bottom-3 left-5 flex flex-wrap items-center gap-2">
              <VegDot isVeg={item.isVeg} size="lg" />
              {item.isBestseller && (
                <span className="rounded-full border border-yellow-400/40 bg-yellow-400/15 px-2.5 py-0.5 text-xs font-bold text-yellow-300 backdrop-blur">
                  ★ Bestseller
                </span>
              )}
              {item.isCustomizable && (
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-gray-200 backdrop-blur">
                  Customizable
                </span>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="p-5 sm:p-7">
            <h2 className="mb-3 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
              {item.name}
            </h2>

            <div className="mb-5 flex items-center gap-3">
              <span className="flex items-center gap-1.5 rounded-xl border border-green-500/20 bg-green-500/10 px-3 py-1">
                <FiStar
                  size={13}
                  className="text-green-400"
                  fill="currentColor"
                />
                <span className="text-sm font-bold text-green-400">
                  {item.rating}
                </span>
                <span className="text-xs text-gray-500">
                  ({item.reviews} ratings)
                </span>
              </span>
              <span
                className={`text-xs font-medium ${item.isVeg ? "text-green-400" : "text-red-400"}`}
              >
                {item.isVeg ? "Vegetarian" : "Non-vegetarian"}
              </span>
            </div>

            <p className="max-w-prose text-[15px] leading-relaxed text-gray-400">
              {item.description}
            </p>
          </div>
        </div>

        {/* Sticky footer */}
        <div className="border-t border-white/10 bg-[#16162a]/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-7">
          {qty === 0 ? (
            <button
              disabled={disabled}
              onClick={() => onAdd(item)}
              className="flex w-full items-center justify-between rounded-2xl bg-primary px-5 py-4 font-bold text-white shadow-lg shadow-primary/30 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{disabled ? "Restaurant is closed" : "Add to cart"}</span>
              <span className="tabular-nums">₹{item.price}</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <Stepper
                size="lg"
                qty={qty}
                onAdd={() => onAdd(item)}
                onRemove={() => onRemove(item)}
              />
              <button
                onClick={onClose}
                className="flex h-12 flex-1 items-center justify-between rounded-xl bg-white px-5 font-bold text-[#16162a] transition hover:bg-white/90 active:scale-[0.98]"
              >
                <span>Done</span>
                <span className="tabular-nums">₹{item.price * qty}</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// ─── Menu Item Card ────────────────────────────────────────────────
const MenuItem = ({ item, qty, disabled, onAdd, onRemove, onOpenModal }) => {
  const [imgErr, setImgErr] = useState(false);

  return (
    <motion.article
      variants={staggerItem}
      className="group relative flex items-start gap-4 rounded-2xl border border-white/5 bg-white/[0.02] p-3 pb-6 transition-colors duration-300 hover:border-white/15 hover:bg-white/[0.05] sm:p-4 sm:pb-7"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenModal(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenModal(item);
          }
        }}
        className="min-w-0 flex-1 cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <div className="mb-2 flex items-center gap-2">
          <VegDot isVeg={item.isVeg} />
          {item.isBestseller && (
            <span className="rounded-md bg-yellow-400/10 px-1.5 py-0.5 text-[10px] font-bold text-yellow-300">
              ★ Bestseller
            </span>
          )}
        </div>
        <h4 className="mb-1 text-[15px] font-semibold leading-snug text-white transition-colors group-hover:text-primary sm:text-base">
          {item.name}
        </h4>
        <div className="mb-2 flex items-center gap-3">
          <span className="text-sm font-bold tabular-nums text-white">
            ₹{item.price}
          </span>
          <span className="flex items-center gap-1 text-xs text-green-400">
            <FiStar size={11} fill="currentColor" /> {item.rating}
            <span className="text-gray-500">({item.reviews})</span>
          </span>
        </div>
        <p className="line-clamp-2 text-xs leading-relaxed text-gray-500 sm:text-[13px]">
          {item.description}
        </p>
        {item.isCustomizable && (
          <p className="mt-2 text-[11px] font-medium text-primary/80">
            Customizable
          </p>
        )}
      </div>

      <div className="relative shrink-0">
        <button
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => onOpenModal(item)}
          className="block h-28 w-28 overflow-hidden rounded-2xl bg-dark ring-1 ring-white/10 sm:h-32 sm:w-32"
        >
          <img
            src={
              imgErr
                ? "https://placehold.co/200x200/1a1a2e/ff6b35?text=🍽️"
                : item.image
            }
            alt={item.name}
            loading="lazy"
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
          />
        </button>

        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
          {qty === 0 ? (
            <motion.button
              whileTap={{ scale: 0.92 }}
              disabled={disabled}
              onClick={() => onAdd(item)}
              className="whitespace-nowrap rounded-xl border border-primary/60 bg-[#1a1a2e] px-7 py-1.5 text-sm font-extrabold text-primary shadow-xl shadow-black/40 transition-colors hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:border-white/10 disabled:text-gray-600 disabled:hover:bg-[#1a1a2e] disabled:hover:text-gray-600"
            >
              {disabled ? "CLOSED" : "ADD"}
            </motion.button>
          ) : (
            <Stepper
              qty={qty}
              onAdd={() => onAdd(item)}
              onRemove={() => onRemove(item)}
            />
          )}
        </div>
      </div>
    </motion.article>
  );
};

// ─── Collapsible Menu Category ─────────────────────────────────────
const MenuCategory = ({
  category,
  items,
  localCart,
  disabled,
  onAdd,
  onRemove,
  onOpenModal,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div>
      <button
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        className="group mb-3 flex w-full items-end justify-between text-left"
      >
        <div>
          <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
            {category}
          </h3>
          <p className="mt-0.5 text-xs text-gray-500">
            {items.length} item{items.length !== 1 ? "s" : ""}
          </p>
        </div>
        <motion.span
          animate={{ rotate: collapsed ? -90 : 0 }}
          className="grid h-8 w-8 place-items-center rounded-full bg-white/5 text-gray-400 transition-colors group-hover:bg-primary/20 group-hover:text-primary"
        >
          <FiChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="-mx-1 overflow-hidden px-1"
          >
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="space-y-3 pb-2 pt-1"
            >
              {items.map((item) => (
                <MenuItem
                  key={item._id}
                  item={item}
                  qty={localCart[item._id] || 0}
                  disabled={disabled}
                  onAdd={onAdd}
                  onRemove={onRemove}
                  onOpenModal={onOpenModal}
                />
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Veg filter segmented control ──────────────────────────────────
const VEG_OPTIONS = [
  { key: null, label: "All" },
  { key: "veg", label: "Veg", isVeg: true },
  { key: "nonveg", label: "Non-veg", isVeg: false },
];

const VegSegment = ({ value, onChange }) => (
  <div className="flex shrink-0 rounded-xl border border-white/5 bg-white/5 p-1">
    {VEG_OPTIONS.map((o) => {
      const active = value === o.key;
      return (
        <button
          key={String(o.key)}
          onClick={() => onChange(o.key)}
          className={`relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors sm:flex-none ${
            active ? "text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          {active && (
            <motion.span
              layoutId="veg-pill"
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
              className="absolute inset-0 rounded-lg bg-white/10 ring-1 ring-white/15"
            />
          )}
          <span className="relative z-10 flex items-center gap-2">
            {o.isVeg !== undefined && <VegDot isVeg={o.isVeg} />}
            {o.label}
          </span>
        </button>
      );
    })}
  </div>
);

// ─── Main Detail Page ──────────────────────────────────────────────
const RestaurantDetail = () => {
  const { id } = useParams();
  const { addToCart } = useAppContext();
  const [restaurant, setRestaurant] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [localCart, setLocalCart] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [vegFilter, setVegFilter] = useState(null);
  const [activeCat, setActiveCat] = useState(null);
  const chipRefs = useRef({});

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 400], [0, 110]);
  const heroScale = useTransform(scrollY, [0, 400], [1.05, 1.2]);

  const closeModal = useCallback(() => setSelectedItem(null), []);

  // ── Fetch restaurant from API (fallback to dummy) ──
  useEffect(() => {
    let cancelled = false;
    const fetchRestaurant = async () => {
      setPageLoading(true);
      try {
        const { data } = await restaurantAPI.getById(id);
        if (!cancelled) setRestaurant(data);
      } catch (err) {
        const found = dummyRestaurants.find((r) => r._id === id);
        if (!cancelled) setRestaurant(found || null);
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    };
    fetchRestaurant();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // ── Hooks must stay above early returns ──
  const filteredMenu = useMemo(() => {
    if (!restaurant) return [];
    const q = search.trim().toLowerCase();
    return (restaurant.menu || [])
      .map((section) => ({
        ...section,
        items: (section.items || []).filter((item) => {
          const matchesSearch =
            !q ||
            item.name?.toLowerCase().includes(q) ||
            item.description?.toLowerCase().includes(q);
          const matchesVeg =
            vegFilter === null ||
            (vegFilter === "veg" && item.isVeg) ||
            (vegFilter === "nonveg" && !item.isVeg);
          return matchesSearch && matchesVeg;
        }),
      }))
      .filter((s) => s.items.length > 0);
  }, [search, vegFilter, restaurant]);

  const totalItemsShown = filteredMenu.reduce(
    (acc, s) => acc + s.items.length,
    0,
  );

  // Keep active category valid
  useEffect(() => {
    if (!filteredMenu.length) return;
    if (!filteredMenu.some((s) => s.category === activeCat))
      setActiveCat(filteredMenu[0].category);
  }, [filteredMenu, activeCat]);

  // Scroll-spy
  useEffect(() => {
    if (!filteredMenu.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting)
            setActiveCat(e.target.getAttribute("data-category"));
        });
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    filteredMenu.forEach((s) => {
      const el = document.getElementById(slug(s.category));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [filteredMenu]);

  // Keep active chip visible on mobile
  useEffect(() => {
    chipRefs.current[activeCat]?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [activeCat]);

  const scrollToCategory = (cat) => {
    setActiveCat(cat);
    document
      .getElementById(slug(cat))
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ── Loading skeleton ──
  if (pageLoading) {
    return (
      <div className="min-h-screen">
        <div className="h-64 animate-pulse bg-white/5 md:h-96" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="relative z-10 -mt-16 animate-pulse rounded-3xl border border-white/10 bg-dark-lighter p-6 sm:-mt-20">
            <div className="mb-4 h-8 w-1/2 rounded-lg bg-white/5" />
            <div className="mb-3 h-4 w-1/3 rounded bg-white/5" />
            <div className="h-3 w-1/4 rounded bg-white/5" />
          </div>
          <div className="mt-8 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse gap-4 rounded-2xl border border-white/5 p-4"
              >
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-3/4 rounded bg-white/5" />
                  <div className="h-3 w-1/2 rounded bg-white/5" />
                  <div className="h-3 w-full rounded bg-white/5" />
                </div>
                <div className="h-28 w-28 shrink-0 rounded-2xl bg-white/5" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <span className="text-6xl">🍽️</span>
        <h2 className="text-xl font-semibold text-white">
          Restaurant not found
        </h2>
        <p className="max-w-xs text-sm text-gray-500">
          It may have been removed or the link is incorrect.
        </p>
        <Link to="/restaurants" className="btn-primary px-6 py-2.5 text-sm">
          Browse restaurants
        </Link>
      </div>
    );
  }

  const closed = restaurant.isOpen === false;

  const handleAdd = (item) => {
    if (closed) return;
    setLocalCart((prev) => ({
      ...prev,
      [item._id]: (prev[item._id] || 0) + 1,
    }));
    addToCart({
      _id: item._id,
      name: item.name,
      price: item.price,
      image: item.image,
    });
  };

  const handleRemove = (item) => {
    setLocalCart((prev) => {
      const current = prev[item._id] || 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[item._id];
        return next;
      }
      return { ...prev, [item._id]: current - 1 };
    });
  };

  const cartTotal = Object.entries(localCart).reduce((acc, [itemId, qty]) => {
    const item = (restaurant.menu || [])
      .flatMap((s) => s.items || [])
      .find((i) => i._id === itemId);
    return acc + (item ? item.price * qty : 0);
  }, 0);
  const cartItemCount = Object.values(localCart).reduce((a, b) => a + b, 0);

  const stats = [
    {
      icon: <FiStar size={14} fill="currentColor" />,
      val: restaurant.rating,
      sub: `${restaurant.totalRatings} ratings`,
      tone: "text-green-400",
    },
    {
      icon: <FiClock size={14} className="text-primary" />,
      val: restaurant.deliveryTime,
      sub: "mins",
      tone: "text-white",
    },
    {
      icon: <FiTruck size={14} className="text-primary" />,
      val: restaurant.deliveryFee === 0 ? "Free" : `₹${restaurant.deliveryFee}`,
      sub: "delivery",
      tone: restaurant.deliveryFee === 0 ? "text-green-400" : "text-white",
    },
  ];

  const filtersActive = vegFilter || search.trim();

  return (
    <MotionConfig reducedMotion="user">
      <motion.div {...pageTransition}>
        {/* ── Hero (parallax) ── */}
        <section className="relative h-64 overflow-hidden md:h-96">
          <motion.img
            style={{ y: heroY, scale: heroScale }}
            src={restaurant.image}
            alt={restaurant.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/50 to-black/40" />

          <Link
            to="/restaurants"
            className="absolute left-4 top-5 flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-4 py-2 text-sm text-white backdrop-blur-md transition hover:bg-primary/80 active:scale-95 md:left-8"
          >
            <FiArrowLeft size={16} /> Restaurants
          </Link>
        </section>

        {/* ── Restaurant Info Card ── */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 -mt-16 rounded-3xl border border-white/10 bg-dark-lighter/80 p-5 shadow-2xl shadow-black/50 backdrop-blur-2xl sm:-mt-20 sm:p-7"
          >
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <span
                  className={`mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                    closed
                      ? "border-red-500/30 bg-red-500/10 text-red-400"
                      : "border-green-500/30 bg-green-500/10 text-green-400"
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    {!closed && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
                    )}
                    <span
                      className={`relative inline-flex h-2 w-2 rounded-full ${closed ? "bg-red-500" : "bg-green-500"}`}
                    />
                  </span>
                  {closed ? "Closed right now" : "Open now"}
                </span>

                <h1 className="mb-3 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                  {restaurant.name}
                </h1>

                <div className="mb-3 flex flex-wrap gap-2">
                  {(restaurant.cuisines || []).map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-white/5 px-3 py-1 text-xs text-gray-300 ring-1 ring-white/10"
                    >
                      {c}
                    </span>
                  ))}
                </div>

                <p className="flex items-center gap-1.5 text-sm text-gray-500">
                  <FiMapPin size={14} className="shrink-0 text-primary" />{" "}
                  {restaurant.location}
                </p>
              </div>

              <div className="grid shrink-0 grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/5 bg-black/20 py-4">
                {stats.map((s, i) => (
                  <div key={i} className="px-5 text-center sm:px-8">
                    <div
                      className={`flex items-center justify-center gap-1.5 text-lg font-bold ${s.tone}`}
                    >
                      {s.icon} {s.val}
                    </div>
                    <div className="mt-0.5 text-[11px] text-gray-500">
                      {s.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {restaurant.offer && (
              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-primary/40 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/20 text-primary">
                  <FiTag size={16} />
                </span>
                <p className="text-sm font-medium text-white">
                  {restaurant.offer}
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* ── Sticky toolbar: search, veg filter, category chips ── */}
        <div className="sticky top-16 z-40 mt-6 border-y border-white/5 bg-dark/80 backdrop-blur-xl md:top-20">
          <div className="mx-auto max-w-6xl space-y-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="flex flex-1 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 transition focus-within:border-primary/60 focus-within:bg-white/[0.07] focus-within:shadow-lg focus-within:shadow-primary/10">
                <FiSearch className="shrink-0 text-gray-500" size={16} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search in ${restaurant.name}`}
                  className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
                />
                <AnimatePresence>
                  {search && (
                    <motion.button
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      aria-label="Clear search"
                      onClick={(e) => {
                        e.preventDefault();
                        setSearch("");
                      }}
                      className="text-gray-500 transition-colors hover:text-white"
                    >
                      <FiX size={15} />
                    </motion.button>
                  )}
                </AnimatePresence>
              </label>
              <VegSegment value={vegFilter} onChange={setVegFilter} />
            </div>

            {filteredMenu.length > 1 && (
              <div
                className={`-mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden ${hideScrollbar}`}
              >
                {filteredMenu.map((s) => (
                  <button
                    key={s.category}
                    ref={(el) => {
                      chipRefs.current[s.category] = el;
                    }}
                    onClick={() => scrollToCategory(s.category)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-300 ${
                      activeCat === s.category
                        ? "bg-white text-[#16162a]"
                        : "bg-white/5 text-gray-300 ring-1 ring-white/10 hover:bg-white/10"
                    }`}
                  >
                    {s.category}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Menu ── */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex gap-10 pb-40 pt-8">
            {/* Sidebar (desktop) */}
            <aside className="hidden w-56 shrink-0 lg:block">
              <nav className="sticky top-44 space-y-1">
                <p className="mb-3 px-3 text-sm font-semibold text-gray-400">
                  Menu
                </p>
                {filteredMenu.map((s) => {
                  const active = activeCat === s.category;
                  return (
                    <button
                      key={s.category}
                      onClick={() => scrollToCategory(s.category)}
                      className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? "text-white"
                          : "text-gray-500 hover:text-gray-200"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="side-active"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-xl bg-white/5"
                        >
                          <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-primary" />
                        </motion.span>
                      )}
                      <span className="relative z-10 truncate pr-2">
                        {s.category}
                      </span>
                      <span className="relative z-10 text-xs tabular-nums text-gray-600">
                        {s.items.length}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Items */}
            <div className="min-w-0 flex-1">
              <AnimatePresence>
                {filtersActive && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mb-6 flex items-center justify-between gap-3 text-xs text-gray-500">
                      <p>
                        {totalItemsShown} item{totalItemsShown !== 1 ? "s" : ""}{" "}
                        found
                        {search.trim() ? ` for "${search}"` : ""}
                        {vegFilter
                          ? ` · ${vegFilter === "veg" ? "Veg only" : "Non-veg only"}`
                          : ""}
                      </p>
                      <button
                        onClick={() => {
                          setVegFilter(null);
                          setSearch("");
                        }}
                        className="flex shrink-0 items-center gap-1 text-gray-400 transition-colors hover:text-primary"
                      >
                        <FiX size={12} /> Clear all
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {filteredMenu.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-3xl border border-dashed border-white/10 py-20 text-center"
                >
                  <span className="mb-3 block text-5xl">🔍</span>
                  <p className="font-medium text-white">
                    Nothing matches your filters
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Try a different word or remove a filter.
                  </p>
                  <button
                    onClick={() => {
                      setVegFilter(null);
                      setSearch("");
                    }}
                    className="mt-5 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 active:scale-95"
                  >
                    Clear filters
                  </button>
                </motion.div>
              ) : (
                filteredMenu.map((section) => (
                  <section
                    key={section.category}
                    id={slug(section.category)}
                    data-category={section.category}
                    className="mb-10 scroll-mt-48 lg:scroll-mt-36"
                  >
                    <MenuCategory
                      category={section.category}
                      items={section.items}
                      localCart={localCart}
                      disabled={closed}
                      onAdd={handleAdd}
                      onRemove={handleRemove}
                      onOpenModal={setSelectedItem}
                    />
                  </section>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ── Item Detail Modal ── */}
        <AnimatePresence>
          {selectedItem && (
            <ItemModal
              item={selectedItem}
              qty={localCart[selectedItem._id] || 0}
              disabled={closed}
              onAdd={handleAdd}
              onRemove={handleRemove}
              onClose={closeModal}
            />
          )}
        </AnimatePresence>

        {/* ── Floating Cart Bar ── */}
        <AnimatePresence>
          {cartItemCount > 0 && !selectedItem && (
            <motion.div
              initial={{ y: 120, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 120, opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
            >
              <Link
                to="/cart"
                className="group flex items-center justify-between rounded-2xl bg-primary px-4 py-3.5 shadow-2xl shadow-primary/40 ring-1 ring-white/20 transition active:scale-[0.98]"
              >
                <div className="flex items-center gap-3">
                  <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-black/20 text-white">
                    <FiShoppingBag size={18} />
                    <motion.span
                      key={cartItemCount}
                      initial={{ scale: 1.6 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-extrabold text-primary"
                    >
                      {cartItemCount}
                    </motion.span>
                  </span>
                  <div className="leading-tight">
                    <div className="text-base font-bold tabular-nums text-white">
                      ₹{cartTotal}
                    </div>
                    <div className="text-xs text-white/70">
                      {cartItemCount} item{cartItemCount !== 1 ? "s" : ""} added
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  View cart
                  <FiArrowLeft
                    className="rotate-180 transition-transform group-hover:translate-x-1"
                    size={16}
                  />
                </div>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </MotionConfig>
  );
};

export default RestaurantDetail;
