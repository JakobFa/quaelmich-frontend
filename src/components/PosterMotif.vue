<script setup lang="ts">
import type { Motif } from '../plan/today'

/** Runde Formen hinter Tagesplakat und Seitenköpfen; auf dem Tagesplakat hängt die Form vom Training ab. Nur Schmuck, deshalb ohne Text. */
defineProps<{ motif: Motif }>()
</script>

<template>
  <!-- Ruhetag: Die Sonne geht unter -->
  <svg v-if="motif === 'sunset'" class="sunset" viewBox="0 0 400 110" aria-hidden="true">
    <circle class="sun" cx="290" cy="96" r="84" />
    <path class="lines" d="M170 58H400M140 70H400M110 82H400M80 94H400M50 106H400" />
  </svg>

  <svg v-else class="corner" viewBox="0 0 400 400" aria-hidden="true">
    <!-- hart: Ringe wie auf einer Zielscheibe -->
    <g v-if="motif === 'rings'" class="rings">
      <circle
        v-for="radius in [108, 164, 220, 276, 332]"
        :key="radius"
        cx="400"
        cy="0"
        :r="radius"
      />
    </g>
    <!-- lange an der Schwelle: zwei Halbkreise, gegeneinander versetzt -->
    <path
      v-else-if="motif === 'halves'"
      class="tone"
      d="M235 0A125 125 0 0 0 235 250ZM235 125A125 125 0 0 1 235 375Z"
    />
    <!-- ruhig: eine große Scheibe -->
    <circle v-else class="tone" cx="235" cy="195" r="180" />
    <circle class="sun" cx="400" cy="0" r="54" />
  </svg>
</template>

<style scoped>
svg {
  position: absolute;
  right: 0;
  z-index: -1;
  pointer-events: none;
}

.corner {
  top: 0;
  width: clamp(380px, 70%, 540px);
}

.sunset {
  bottom: 0;
  width: 100%;
  max-width: 520px;
}

.sun {
  fill: var(--color-hot);
}

.tone {
  fill: var(--color-plum-light);
}

.rings {
  fill: none;
  stroke: var(--color-plum-light);
  stroke-width: 28;
}

.lines {
  fill: none;
  stroke: var(--color-plum);
  stroke-width: 5;
}
</style>
