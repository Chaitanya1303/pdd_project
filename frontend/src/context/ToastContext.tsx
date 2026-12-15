import React, { createContext, useCallback, useContext, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { AlertCircle, CheckCircle2, Info } from "lucide-react-native";
import { C, Radius } from "../theme/tokens";

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastCtxType {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastCtx = createContext<ToastCtxType>({
  showToast: () => {},
});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastCtx.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 ? (
        <View style={styles.container} pointerEvents="none">
          {toasts.map((t) => {
            const Icon =
              t.tone === "success" ? CheckCircle2 : t.tone === "error" ? AlertCircle : Info;
            const fg =
              t.tone === "success" ? C.mint : t.tone === "error" ? C.coral : C.teal;
            return (
              <View key={t.id} style={styles.toast}>
                <Icon size={16} color={fg} />
                <Text style={styles.text}>{t.message}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </ToastCtx.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 24,
    right: 20,
    left: 20,
    alignItems: "flex-end",
    gap: 8,
    zIndex: 9999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: "rgba(12, 40, 36, 0.94)",
    borderWidth: 1,
    borderColor: C.borderMint,
    maxWidth: 420,
    ...(Platform.OS === "web"
      ? ({
          backdropFilter: "blur(20px)",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.38)",
        } as any)
      : null),
  },
  text: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
  },
});
