"use client";

import { useEffect, useState, useCallback } from "react";

export function useNotificationPrompt() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSupported(true);
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  }, []);

  return { permission, supported, requestPermission };
}

/**
 * Affiche une notification locale (pas de push serveur nécessaire) pour
 * rappeler à l'utilisateur qu'il reste des plats à swiper.
 * À appeler par exemple quand l'utilisateur quitte l'appli avec des plats
 * restants, ou via un Service Worker periodic sync si supporté.
 */
export async function notifyRemainingDishes(count: number) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (count <= 0) return;

  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.ready;
    registration.showNotification("MealSwipe", {
      body: `Il te reste ${count} plat${count > 1 ? "s" : ""} à swiper pour préparer la semaine.`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: "mealswipe-reminder",
    });
  } else {
    new Notification("MealSwipe", {
      body: `Il te reste ${count} plat${count > 1 ? "s" : ""} à swiper pour préparer la semaine.`,
      icon: "/icons/icon-192.png",
    });
  }
}
