import type { RouteRecordRaw } from "vue-router";

export const calculadoraRoutes: RouteRecordRaw = {
  path: "calculator",
  component: () => import("@/modules/calculadora/layouts/ListLayout.vue"),
  children: [
    {
      path: "",
      name: "calculator",
      component: () => import("@/modules/calculadora/views/CalculadoraView.vue"),
      meta: {
        requiresAuth: true,
        title: "Calculadora de cuotas",
      },
    },
    
    
  ],
};