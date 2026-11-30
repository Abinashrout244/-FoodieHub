import { useEffect, useState } from "react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

import {
  FiDollarSign,
  FiShoppingBag,
  FiList,
  FiUsers,
  FiTrendingUp,
  FiTrendingDown,
  FiRefreshCw,
} from "react-icons/fi";

import { dashboardAPI } from "../services/api";

// Chart colors
const COLORS = ["#f97316", "#fb923c", "#facc15", "#38bdf8", "#a78bfa"];
const PRIMARY = "#f97316";
const ACCENT = "#facc15";

const statIcons = {
  "Total Revenue": FiDollarSign,
  "Total Orders": FiShoppingBag,
  "Menu Items": FiList,
  Customers: FiUsers,
};

const statusStyles = {
  Delivered: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  Confirmed: "bg-blue-500/10 text-blue-400 ring-blue-500/20",
  Preparing: "bg-amber-500/10 text-amber-400 ring-amber-500/20",
  Processing: "bg-sky-500/10 text-sky-400 ring-sky-500/20",
  "Out for Delivery": "bg-violet-500/10 text-violet-400 ring-violet-500/20",
  Pending: "bg-sky-500/10 text-sky-400 ring-sky-500/20",
  Cancelled: "bg-red-500/10 text-red-400 ring-red-500/20",
};

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const ChartTooltip = ({ active, payload, label, prefix = "", suffix = "" }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-white/10 bg-dark-lighter/95 backdrop-blur px-3 py-2 shadow-xl shadow-black/40">
      {label && (
        <p className="text-[11px] uppercase tracking-wider text-gray-500 mb-1">
          {label}
        </p>
      )}

      {payload.map((p) => (
        <p
          key={p.dataKey || p.name}
          className="text-sm font-semibold text-white"
        >
          {prefix}
          {Number(p.value || 0).toLocaleString("en-IN")}
          {suffix}
        </p>
      ))}
    </div>
  );
};

const Card = ({ title, subtitle, children, className = "" }) => (
  <div
    className={`rounded-2xl border border-white/10 bg-dark-lighter p-5 ${className}`}
  >
    <div className="mb-5">
      <h3 className="text-base font-semibold text-white">{title}</h3>
      {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const EmptyState = ({ message }) => (
  <div className="h-full flex items-center justify-center text-sm text-gray-500">
    {message}
  </div>
);

const Home = () => {
  const [dashboard, setDashboard] = useState({
    stats: [],
    revenueData: [],
    categoryData: [],
    topItems: [],
    recentOrders: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await dashboardAPI.getStats();

      // Axios response contains the backend JSON inside response.data
      const data = response.data;

      setDashboard({
        stats: data.stats || [],
        revenueData: data.revenueData || [],
        categoryData: data.categoryData || [],
        topItems: data.topItems || [],
        recentOrders: data.recentOrders || [],
      });
    } catch (err) {
      console.error("Dashboard fetch error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to load dashboard data. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const { stats, revenueData, categoryData, topItems, recentOrders } =
    dashboard;

  if (loading && stats.length === 0) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-dark text-white">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/20">
          <FiShoppingBag size={28} />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Foodie<span className="text-primary">Hub</span>
        </h1>
        <div
          className="mt-6 h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-primary"
          role="status"
          aria-label="Loading dashboard"
        />
        <p className="mt-3 text-sm text-gray-400">Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="pl-12 md:pl-0 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Dashboard
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Overview of your food orders and sales this week
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-dark-lighter px-3 py-2 text-sm text-gray-300 hover:text-white hover:border-primary/30 transition-colors disabled:opacity-50"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <span>{error}</span>

          <button
            onClick={fetchDashboard}
            className="font-semibold hover:text-white"
          >
            Try again
          </button>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ label, value, change = 0 }) => {
          const Icon = statIcons[label] || FiShoppingBag;
          const up = Number(change) >= 0;

          const displayValue =
            label === "Total Revenue"
              ? formatCurrency(value)
              : Number(value || 0).toLocaleString("en-IN");

          return (
            <div
              key={label}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-dark-lighter p-5 hover:border-primary/30 transition-colors duration-300"
            >
              <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-primary/10 blur-2xl group-hover:bg-primary/20 transition-colors" />

              <div className="relative flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-400">{label}</p>

                  <p className="mt-2 text-2xl font-bold text-white">
                    {loading ? "..." : displayValue}
                  </p>
                </div>

                <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 text-primary ring-1 ring-primary/20">
                  <Icon size={20} />
                </span>
              </div>

              <div className="relative mt-4 flex items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                    up
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-red-500/10 text-red-400"
                  }`}
                >
                  {up ? (
                    <FiTrendingUp size={12} />
                  ) : (
                    <FiTrendingDown size={12} />
                  )}
                  {Math.abs(Number(change) || 0)}%
                </span>

                <span className="text-gray-500">vs last week</span>
              </div>
            </div>
          );
        })}

        {loading &&
          stats.length === 0 &&
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-white/10 bg-dark-lighter p-5 animate-pulse h-36"
            />
          ))}
      </div>

      {/* Revenue + Category */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card
          title="Revenue Overview"
          subtitle="Daily revenue for the last 7 days"
          className="xl:col-span-2"
        >
          <div className="h-72">
            {loading ? (
              <EmptyState message="Loading revenue data..." />
            ) : revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={revenueData}
                  margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="revGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={PRIMARY}
                        stopOpacity={0.45}
                      />
                      <stop offset="100%" stopColor={PRIMARY} stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${v / 1000}k`}
                  />

                  <Tooltip
                    content={<ChartTooltip prefix="₹" />}
                    cursor={{ stroke: "rgba(255,255,255,0.15)" }}
                  />

                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke={PRIMARY}
                    strokeWidth={2.5}
                    fill="url(#revGradient)"
                    activeDot={{
                      r: 5,
                      fill: ACCENT,
                      stroke: PRIMARY,
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No revenue data available yet" />
            )}
          </div>
        </Card>

        <Card title="Orders by Category" subtitle="Share of total orders">
          <div className="h-52">
            {loading ? (
              <EmptyState message="Loading categories..." />
            ) : categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>

                  <Tooltip content={<ChartTooltip suffix="%" />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No category data available yet" />
            )}
          </div>

          <ul className="mt-4 space-y-2">
            {categoryData.map((c, i) => (
              <li
                key={c.name}
                className="flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-2 text-gray-400">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: COLORS[i % COLORS.length],
                    }}
                  />

                  {c.name}
                </span>

                <span className="font-medium text-white">{c.value}%</span>
              </li>
            ))}

            {!loading && categoryData.length === 0 && (
              <li className="text-center text-xs text-gray-500">
                No category breakdown yet
              </li>
            )}
          </ul>
        </Card>
      </div>

      {/* Orders per day + Top items */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Orders per Day" subtitle="Number of orders received">
          <div className="h-64">
            {loading ? (
              <EmptyState message="Loading orders..." />
            ) : revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={revenueData}
                  margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip
                    content={<ChartTooltip suffix=" orders" />}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />

                  <Bar
                    dataKey="orders"
                    fill={PRIMARY}
                    radius={[8, 8, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No order data available yet" />
            )}
          </div>
        </Card>

        <Card title="Top Selling Items" subtitle="Most ordered this week">
          <div className="h-64">
            {loading ? (
              <EmptyState message="Loading top items..." />
            ) : topItems.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topItems}
                  layout="vertical"
                  margin={{ top: 0, right: 10, left: 10, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    horizontal={false}
                  />

                  <XAxis
                    type="number"
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#9ca3af"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={110}
                  />

                  <Tooltip
                    content={<ChartTooltip suffix=" sold" />}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />

                  <Bar
                    dataKey="sold"
                    fill={ACCENT}
                    radius={[0, 8, 8, 0]}
                    maxBarSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No delivered items to display yet" />
            )}
          </div>
        </Card>
      </div>

      {/* Recent orders */}
      <Card title="Recent Orders" subtitle="Latest orders from your customers">
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-gray-500">
                <th className="pb-3 font-medium">Order</th>
                <th className="pb-3 font-medium">Customer</th>
                <th className="pb-3 font-medium">Items</th>
                <th className="pb-3 font-medium">Total</th>
                <th className="pb-3 font-medium text-right">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {recentOrders.map((o) => (
                <tr
                  key={o.id}
                  className="hover:bg-white/[0.03] transition-colors"
                >
                  <td className="py-3.5 font-semibold text-white">{o.id}</td>

                  <td className="py-3.5 text-gray-300">{o.customer}</td>

                  <td className="py-3.5 text-gray-500">{o.items}</td>

                  <td className="py-3.5 font-medium text-white">{o.total}</td>

                  <td className="py-3.5 text-right">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
                        statusStyles[o.status] ||
                        "bg-gray-500/10 text-gray-400 ring-gray-500/20"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}

              {!loading && recentOrders.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-gray-500">
                    No orders found yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default Home;
