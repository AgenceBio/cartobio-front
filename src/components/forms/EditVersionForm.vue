<script setup>
import { computed, ref } from "vue";
import { useFocus } from "@vueuse/core";
import Modal from "@/components/widgets/Modal.vue";
import { reactive } from "vue";
import toast from "@/utils/toast.js";
import { usePermissions } from "@/stores/permissions.js";
import { useRecordStore } from "@/stores/record.js";
import { useOperatorStore } from "@/stores/operator.js";

const emit = defineEmits(["close"]);

const recordStore = useRecordStore();
const operatorStore = useOperatorStore();
const permissions = usePermissions();

const { record } = recordStore;
const autofocusedElement = ref();
useFocus(autofocusedElement, { initialValue: true });

const currentYear = new Date().getFullYear();

const patch = reactive({
  version_name: record.version_name,
  annee_reference_controle: record.annee_reference_controle,
  audit_date: record.audit_date,
  certification_date_debut: record.certification_date_debut,
  certification_date_fin: record.certification_date_fin,
});

const datesCertificationConflict = computed(() => {
  if (!patch.certification_date_debut || !patch.certification_date_fin) {
    return false;
  }
  const debutCertificationDate = new Date(patch.certification_date_debut);
  const finCertificationDate = new Date(patch.certification_date_fin);
  return debutCertificationDate >= finCertificationDate;
});

const dateConflict = computed(() => {
  let newDate;
  try {
    newDate = new Date(patch.audit_date).toISOString().split("T")[0];
  } catch {
    return;
  }
  return operatorStore.records?.find(
    (otherRecord) => otherRecord.audit_date === newDate && record.record_id !== otherRecord.record_id,
  );
});

function save() {
  recordStore.updateInfo({
    version_name: patch.version_name,
    annee_reference_controle: patch.annee_reference_controle,
    ...(patch.audit_date && { audit_date: patch.audit_date }),
    ...(patch.certification_date_debut && { certification_date_debut: patch.certification_date_debut }),
    ...(patch.certification_date_fin && { certification_date_fin: patch.certification_date_fin }),
  });

  toast.success("La version a bien été modifiée");
  emit("close");
}
</script>

<template>
  <Modal @close="$emit('close')" v-bind="$attrs" icon="fr-icon-edit-fill">
    <template #title>Modifier la version</template>

    <form @submit.prevent="save" id="version-edit-form">
      <div class="fr-input-group">
        <label for="version_name" class="fr-input-group__label">Nom de la version du parcellaire</label>
        <span class="fr-hint-text">Ex: Parcellaire audité 2023</span>
        <input type="text" id="version_name" class="fr-input" v-model="patch.version_name" ref="autofocusedElement" />
      </div>

      <div class="fr-input-group">
        <label for="annee_reference_controle" class="fr-label">Année de référence contrôle</label>
        <select
          class="fr-select small"
          name="annee_reference_controle"
          id="annee_reference_controle"
          v-model="patch.annee_reference_controle"
        >
          <option :value="currentYear" :key="currentYear">{{ currentYear }}</option>
          <option :value="currentYear - 1" :key="currentYear - 1">{{ currentYear - 1 }}</option>
          <option :value="currentYear - 2" :key="currentYear - 2">{{ currentYear - 2 }}</option>
        </select>
      </div>

      <div v-if="patch.audit_date && permissions.canChangeAuditDate" class="fr-input-group">
        <label for="audit_date" class="fr-input-group__label">Date d'audit</label>
        <input type="date" id="audit_date" class="fr-input" v-model="patch.audit_date" />
      </div>

      <div v-if="dateConflict" class="fr-alert fr-alert--error fr-mb-2w">
        <p class="fr-text--sm">
          La version
          <router-link
            :to="`/exploitations/${operatorStore.operator.numeroBio}/${dateConflict.record_id}`"
            :title="`Consulter la version ${dateConflict.version_name}`"
          >
            {{ dateConflict.version_name }}
          </router-link>
          possède déjà la même date d'audit.
        </p>
        <p class="fr-text--sm">
          Deux versions ne peuvent pas avoir la même date d'audit. Vous pouvez cependant supprimer l'autre version ou
          modifier sa date d'audit.
        </p>
      </div>

      <div
        v-if="record.certification_state === 'CERTIFIED' && permissions.canChangeCertificationDate"
        class="fr-input-group"
      >
        <label for="certification_date_debut" class="fr-input-group__label"
          >Date de début de validité du certificat</label
        >
        <input
          type="date"
          id="certification_date_debut"
          class="fr-input"
          v-model="patch.certification_date_debut"
          required
        />
      </div>

      <div
        v-if="record.certification_state === 'CERTIFIED' && permissions.canChangeCertificationDate"
        class="fr-input-group"
      >
        <label for="certification_date_fin" class="fr-input-group__label">Date de fin de validité du certificat</label>
        <input
          type="date"
          id="certification_date_fin"
          class="fr-input"
          v-model="patch.certification_date_fin"
          required
        />
      </div>

      <div v-if="datesCertificationConflict" class="fr-alert fr-alert--error fr-mb-2w">
        <p class="fr-text--sm">
          La date de début de validité du certificat doit être antérieure à la date de fin de validité de celui-ci.
        </p>
      </div>
    </form>

    <template #footer>
      <ul class="fr-btns-group fr-btns-group--inline">
        <li>
          <button
            type="submit"
            class="fr-btn"
            form="version-edit-form"
            :disabled="dateConflict || datesCertificationConflict"
            aria-label="Enregister le parcellaire"
          >
            Enregistrer
          </button>
        </li>
        <li>
          <button
            class="fr-btn fr-btn--tertiary"
            @click="$emit('close')"
            aria-label="Annuler les modifications en cours"
          >
            Annuler
          </button>
        </li>
      </ul>
    </template>
  </Modal>
</template>

<style scoped>
.fr-select.small {
  width: 30%;
}
</style>
