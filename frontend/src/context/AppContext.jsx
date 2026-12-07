import { createContext, useContext, useState, useEffect, useRef } from "react";
import { authAPI, productAPI, cartAPI } from "../services/api";
import toast from "react-hot-toast";
import dummyProducts from "../utils/dummyData";

const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        const localCart = localStorage.getItem("guestCart");
        return localCart ? JSON.parse(localCart) : [];
      }
      return [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);
  const [isAppLoaded, setIsAppLoaded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const initializationStarted = useRef(false);

  // Check for stored auth on mount
  useEffect(() => {
    // React StrictMode replays effects in development. Keep startup data
    // loading to one request so overlapping responses cannot clear products.
    if (initializationStarted.current) return;
    initializationStarted.current = true;

    const initializeApp = async () => {
      const token = localStorage.getItem("token");

      const fetchPromises = [fetchProducts()];

      if (token) {
        fetchPromises.push(fetchCart());
      }

      await Promise.all(fetchPromises);
      setIsAppLoaded(true);
    };

    initializeApp();
  }, []);

  // Fetch products (uses dummy data as fallback)
  // const fetchProducts = async (category) => {
  //   try {
  //     setLoading(true);
  //     const cat = category === 'All' ? '' : category;
  //     const { data } = await productAPI.getAll(cat);
  //     if (data && data.length > 0) {
  //       setProducts(data);
  //     } else {
  //       // Use dummy data when backend has no products yet
  //       const filtered = cat
  //         ? dummyProducts.filter((p) => p.category === cat)
  //         : dummyProducts;
  //       setProducts(filtered);
  //     }
  //   } catch (error) {
  //     console.error('Failed to fetch products, using dummy data:', error);
  //     // Fallback to dummy data if API fails
  //     const cat = category === 'All' ? '' : category;
  //     const filtered = cat
  //       ? dummyProducts.filter((p) => p.category === cat)
  //       : dummyProducts;
  //     setProducts(filtered);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const fetchProducts = async (category) => {
    setLoading(true);

    const cat = category === "All" ? "" : category;
    const maxRetries = 2;

    try {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const { data } = await productAPI.getAll(cat);

          setProducts(Array.isArray(data) ? data : []);
          return;
        } catch (error) {
          console.error(
            `Product fetch failed (attempt ${attempt + 1}):`,
            error,
          );

          const status = error.response?.status;

          // Don't retry client/authentication errors
          if ([400, 401, 403, 404].includes(status)) {
            throw error;
          }

          // Stop after the final attempt
          if (attempt === maxRetries) {
            throw error;
          }

          // Wait before retrying
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
      }
    } catch (error) {
      console.error("Failed to load products:", error);
      setProducts([]);
      toast.error("Failed to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch cart from server (logged-in users)
  const fetchCart = async () => {
    try {
      const { data } = await cartAPI.get();
      setCart(data.items || []);
    } catch (error) {
      console.error("Failed to fetch cart:", error);
    }
  };

  // Login
  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);

    // Sync guest cart to server
    const guestCart = JSON.parse(localStorage.getItem("guestCart") || "[]");
    if (guestCart.length > 0) {
      for (const item of guestCart) {
        try {
          const product = item.productId || {};
          const pid = product._id || item.productId;
          await cartAPI.add(pid, item.quantity, {
            name: product.name,
            image: product.image,
            price: product.price,
          });
        } catch (e) {
          // ignore sync errors
        }
      }
      localStorage.removeItem("guestCart");
    }

    await fetchCart();
    toast.success(`Welcome back, ${data.name}!`);
    return data;
  };

  // Signup
  const signup = async (userData) => {
    const { data } = await authAPI.signup(userData);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    toast.success(`Welcome, ${data.name}!`);
    return data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setCart([]);
    toast.success("Logged out successfully");
  };

  // checkemail
  const checkEmail = async (email) => {
    const { data } = await authAPI.checkEmail({
      email: email.trim().toLowerCase(),
    });

    return data;
  };

  // Add to cart
  const addToCart = async (product) => {
    if (user) {
      try {
        const { data } = await cartAPI.add(product._id, 1, {
          name: product.name,
          image: product.image,
          price: product.price,
        });
        setCart(data.items || []);
        toast.success("Added to cart!");
      } catch (error) {
        toast.error("Failed to add to cart");
      }
    } else {
      // Guest cart (local storage)
      const existing = cart.find(
        (item) => (item.productId?._id || item.productId) === product._id,
      );
      let newCart;
      if (existing) {
        newCart = cart.map((item) =>
          (item.productId?._id || item.productId) === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      } else {
        newCart = [...cart, { productId: product, quantity: 1 }];
      }
      setCart(newCart);
      localStorage.setItem("guestCart", JSON.stringify(newCart));
      toast.success("Added to cart!");
    }
  };

  // Update cart item quantity
  const updateCartQuantity = async (productId, quantity) => {
    if (user) {
      try {
        const { data } = await cartAPI.update(productId, quantity);
        setCart(data.items || []);
      } catch (error) {
        toast.error("Failed to update cart");
      }
    } else {
      let newCart;
      if (quantity <= 0) {
        newCart = cart.filter(
          (item) => (item.productId?._id || item.productId) !== productId,
        );
      } else {
        newCart = cart.map((item) =>
          (item.productId?._id || item.productId) === productId
            ? { ...item, quantity }
            : item,
        );
      }
      setCart(newCart);
      localStorage.setItem("guestCart", JSON.stringify(newCart));
    }
  };

  // Remove from cart
  const removeFromCart = async (productId) => {
    if (user) {
      try {
        const { data } = await cartAPI.remove(productId);
        setCart(data.items || []);
        toast.success("Removed from cart");
      } catch (error) {
        toast.error("Failed to remove item");
      }
    } else {
      const newCart = cart.filter(
        (item) => (item.productId?._id || item.productId) !== productId,
      );
      setCart(newCart);
      localStorage.setItem("guestCart", JSON.stringify(newCart));
      toast.success("Removed from cart");
    }
  };

  // Clear cart
  const clearCart = async () => {
    if (user) {
      try {
        await cartAPI.clear();
      } catch (e) {}
    }
    setCart([]);
    localStorage.removeItem("guestCart");
  };

  const value = {
    user,
    products,
    cart,
    loading,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    fetchProducts,
    login,
    signup,
    logout,
    checkEmail,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    fetchCart,
    isAppLoaded,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContext;
