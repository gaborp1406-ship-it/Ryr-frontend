import type { RouteRecordRaw } from "vue-router";

export const ariaRoutes: RouteRecordRaw = {
  path: "reservations-complaints",
  component: () => import("@/modules/ARIA/layouts/ListLayout.vue"),
  children: [
    {
      path: "",
      name: "reservations-complaints",
      component: () => import("@/modules/ARIA/views/AriaView.vue"),
      meta: {
        requiresAuth: true,
        title: "Reservaciones y Reclamos",
      },
    },
    
    
  ],
};