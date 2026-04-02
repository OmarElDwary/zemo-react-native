import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const USER_STORAGE_KEY = "@zemo_user";
const DEV_BYPASS_AUTH = true;

interface UserData {
  phone: string;
  firstName: string;
  lastName: string;
}

interface UserContextValue {
  phone: string;
  firstName: string;
  lastName: string;
  isLoggedIn: boolean;
  isLoading: boolean;
  login: (phone: string, firstName: string, lastName: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<UserData>) => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

const DEV_USER: UserData = {
  phone: "01000000000",
  firstName: "Omar",
  lastName: "Dev",
};

export function UserProvider({ children }: { children: ReactNode }) {
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (DEV_BYPASS_AUTH) {
          setPhone(DEV_USER.phone);
          setFirstName(DEV_USER.firstName);
          setLastName(DEV_USER.lastName);
          setIsLoggedIn(true);
          return;
        }

        const stored = await AsyncStorage.getItem(USER_STORAGE_KEY);
        if (stored) {
          const data: UserData = JSON.parse(stored);
          setPhone(data.phone);
          setFirstName(data.firstName);
          setLastName(data.lastName);
          setIsLoggedIn(true);
        }
      } catch {
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (p: string, fn: string, ln: string) => {
    const data: UserData = { phone: p, firstName: fn, lastName: ln };

    if (!DEV_BYPASS_AUTH) {
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data));
    }

    setPhone(p);
    setFirstName(fn);
    setLastName(ln);
    setIsLoggedIn(true);
  }, []);

  const logout = useCallback(async () => {
    if (!DEV_BYPASS_AUTH) {
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
      setPhone("");
      setFirstName("");
      setLastName("");
      setIsLoggedIn(false);
      return;
    }

    setPhone(DEV_USER.phone);
    setFirstName(DEV_USER.firstName);
    setLastName(DEV_USER.lastName);
    setIsLoggedIn(true);
  }, []);

  const updateUser = useCallback(
    async (data: Partial<UserData>) => {
      const current: UserData = { phone, firstName, lastName };
      const updated = { ...current, ...data };

      if (!DEV_BYPASS_AUTH) {
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      }

      if (data.phone !== undefined) setPhone(data.phone);
      if (data.firstName !== undefined) setFirstName(data.firstName);
      if (data.lastName !== undefined) setLastName(data.lastName);
    },
    [phone, firstName, lastName]
  );

  const value = useMemo(
    () => ({
      phone,
      firstName,
      lastName,
      isLoggedIn,
      isLoading,
      login,
      logout,
      updateUser,
    }),
    [phone, firstName, lastName, isLoggedIn, isLoading, login, logout, updateUser]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}