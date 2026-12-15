<route lang="yaml">
meta:
  requiresAuth: true
  requiredRoles: ["admin"]
  seo:
    title: Vérifier l'authenticité d'une attestation CartoBio
</route>

<template>
  <div class="fr-container fr-my-5w">
    <nav role="navigation" class="fr-breadcrumb fr-mb-4w" aria-label="vous êtes ici :">
      <ol class="fr-breadcrumb__list">
        <li><router-link class="fr-breadcrumb__link" to="/">Accueil</router-link></li>
        <li><a class="fr-breadcrumb__link" aria-current="page">Vérifier une attestation</a></li>
      </ol>
    </nav>

    <div class="fr-grid-row fr-grid-row--gutters">
      <div class="fr-col-12 fr-col-md-8">
        <h1>Vérifier une attestation</h1>
        <p class="fr-text--lead">Assurez-vous qu'une attestation PDF a bien été générée par CartoBio</p>

        <form class="fr-mb-4w" @submit.prevent="verifier">
          <fieldset class="fr-fieldset">
            <legend class="fr-fieldset__legend fr-sr-only">Attestation à vérifier</legend>
            <div class="fr-fieldset__element">
              <div class="fr-upload-group" :class="{ 'fr-upload-group--error': erreurFichier }">
                <label class="fr-label" for="attestation-pdf">
                  Attestation au format PDF
                  <span class="fr-hint-text">Taille maximale : 20 Mo. Format supporté : pdf.</span>
                </label>
                <input
                  id="attestation-pdf"
                  ref="champFichier"
                  class="fr-upload"
                  type="file"
                  accept=".pdf,application/pdf"
                  :aria-describedby="erreurFichier ? 'attestation-pdf-erreur' : undefined"
                  :disabled="enCours"
                  @change="choisir"
                />
                <p v-if="erreurFichier" id="attestation-pdf-erreur" class="fr-error-text">{{ erreurFichier }}</p>
              </div>
            </div>
            <div class="fr-fieldset__element">
              <ul class="fr-btns-group fr-btns-group--inline-md fr-btns-group--icon-left">
                <li>
                  <button type="submit" class="fr-btn fr-icon-search-line" :disabled="enCours">
                    {{ enCours ? "Vérification en cours…" : "Vérifier l'attestation" }}
                  </button>
                </li>
                <li v-if="resultat || erreur">
                  <button type="button" class="fr-btn fr-btn--tertiary fr-icon-refresh-line" @click="reinitialiser">
                    Vérifier une autre attestation
                  </button>
                </li>
              </ul>
            </div>
          </fieldset>
        </form>

        <div aria-live="polite">
          <div v-if="erreur" class="fr-alert fr-alert--error">
            <h2 class="fr-alert__title">Vérification impossible</h2>
            <p>{{ erreur }}</p>
          </div>
          <div v-else-if="resultat?.authentique" class="fr-alert fr-alert--success">
            <h2 class="fr-alert__title">Attestation authentique</h2>
            <p>Ce fichier a été généré par CartoBio et n'a pas été modifié depuis.</p>
            <ul class="fr-mt-2v">
              <li>Document : {{ TYPES[resultat.type] }}</li>
              <li>Numéro bio de l'opérateur : {{ resultat.numeroBio }}</li>
              <li>Généré le : {{ formatDateTime(resultat.createdAt) }}</li>
            </ul>
            <p v-if="resultat.plusRecent === false" class="fr-mt-2v">
              Cette attestation a été regénérée depuis : une version plus récente existe pour cet opérateur.
            </p>
          </div>
          <div v-else-if="resultat" class="fr-alert fr-alert--warning">
            <h2 class="fr-alert__title">Attestation non reconnue</h2>
            <p>
              Ce fichier n'a pas été généré par CartoBio, ou il a été modifié après sa génération. Demandez
              l'attestation d'origine à l'opérateur.
            </p>
          </div>
        </div>
      </div>

      <div class="fr-col-12 fr-col-md-4">
        <div class="fr-callout fr-icon-information-line">
          <h2 class="fr-callout__title fr-h5">Comment ça marche ?</h2>
          <p class="fr-callout__text fr-text--sm">
            CartoBio garde une empreinte unique de chaque attestation qu'il génère. La moindre modification du fichier
            change cette empreinte : l'attestation n'est alors plus reconnue.
          </p>
          <p class="fr-callout__text fr-text--sm">
            Le fichier déposé n'est pas conservé. Une attestation imprimée ou scannée ne peut pas être vérifiée.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { isAxiosError } from "axios";
import type { VerifyPdfResponse } from "@agencebio/cartobio-types";
import { verifyPdf } from "@/api/endpoints/exports.api";

const TYPES = {
  complete: "Attestation de production",
  "pac-details": "Attestation PAC",
  "pac-complet": "Liste des parcelles PAC",
} as const;

const champFichier = ref<HTMLInputElement | null>(null);
const fichier = ref<File | null>(null);
const enCours = ref(false);
const erreurFichier = ref<string | null>(null);
const erreur = ref<string | null>(null);
const resultat = ref<VerifyPdfResponse | null>(null);

function formatDateTime(date: string): string {
  return new Date(date).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
}

function choisir(event: Event): void {
  fichier.value = (event.target as HTMLInputElement).files?.[0] ?? null;
  erreurFichier.value = null;
  erreur.value = null;
  resultat.value = null;
}

function reinitialiser(): void {
  if (champFichier.value) champFichier.value.value = "";
  fichier.value = null;
  erreurFichier.value = null;
  erreur.value = null;
  resultat.value = null;
  champFichier.value?.focus();
}

async function verifier(): Promise<void> {
  if (!fichier.value) {
    erreurFichier.value = "Sélectionnez une attestation au format PDF.";
    champFichier.value?.focus();
    return;
  }

  enCours.value = true;
  erreur.value = null;
  resultat.value = null;
  try {
    resultat.value = await verifyPdf(fichier.value);
  } catch (error) {
    erreur.value =
      isAxiosError(error) && error.response?.data?.message ? error.response.data.message : "Réessayez plus tard.";
  } finally {
    enCours.value = false;
  }
}
</script>
