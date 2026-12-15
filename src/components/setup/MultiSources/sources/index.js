import { markRaw } from "vue";
import { sources } from "@/referentiels/imports.js";

import AnyGeoFeaturesImport from "@/components/setup/MultiSources/sources/AnyGeo.vue";
import GeofoliaFeaturesImport from "@/components/setup/MultiSources/sources/Geofolia.vue";
import CviFeaturesImport from "@/components/setup/MultiSources/sources/Cvi.vue";
import MesParcellesFeaturesImport from "@/components/setup/MultiSources/sources/MesParcelles.vue";
import TelepacFeaturesImport from "@/components/setup/MultiSources/sources/Telepac.vue";

export default {
  [sources.ANYGEO]: {
    label: "Fichier géographique",
    component: markRaw(AnyGeoFeaturesImport),
  },
  [sources.CVI]: {
    label: "ProDouanes (CVI)",
    component: markRaw(CviFeaturesImport),
  },
  [sources.GEOFOLIA]: {
    label: "Geofolia",
    component: markRaw(GeofoliaFeaturesImport),
  },
  [sources.MESPARCELLES]: {
    label: "MesParcelles",
    component: markRaw(MesParcellesFeaturesImport),
  },
  [sources.TELEPAC]: {
    label: "Telepac",
    component: markRaw(TelepacFeaturesImport),
  },
};

export const DEFAULT_SOURCE = sources.TELEPAC;
