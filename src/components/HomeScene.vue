<script setup lang="ts">
/** Plakat der Startseite: drei Fahrer am Berg vor der Sonne. Nur Schmuck, deshalb ohne Text. */

/** Jeder Fahrer steht mit den Rädern auf der Straße (Steigung wie im Pfad der Straße unten) */
const riders = [
  { x: 280, jersey: 'lilac' },
  { x: 392, jersey: 'light' },
  { x: 512, jersey: 'plum' },
]
const roadY = (x: number) => 300 - (x - 200) * 0.2
</script>

<template>
  <svg viewBox="0 0 800 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle class="sun" cx="450" cy="205" r="185" />
    <path class="far" d="M-20 380A150 150 0 0 1 280 380ZM560 380A190 190 0 0 1 940 380Z" />

    <path class="hill" d="M0 380V332C80 332 130 314 200 300L640 212C710 198 750 190 800 190V380Z" />
    <path class="road" d="M0 358C80 358 130 340 200 326L640 238C710 224 750 216 800 216" />

    <g
      v-for="rider in riders"
      :key="rider.x"
      :transform="`translate(${rider.x} ${roadY(rider.x) - 22}) rotate(-11.3) scale(1.15)`"
    >
      <g class="bike">
        <circle r="17" />
        <circle cx="52" r="17" />
        <path d="M0 0L22 0L14 -28L42 -30L22 0M14 -28L0 0M42 -30L52 0M41 -36L50 -35L52 -29" />
      </g>
      <path class="leg" d="M14 -36L33 -24L26 4" />
      <path class="leg" d="M14 -36L27 -17L17 -6" />
      <path class="back" :class="rider.jersey" d="M14 -38C16 -52 26 -59 39 -56" />
      <path class="arm" d="M39 -55L42 -42L51 -35" />
      <circle class="head" cx="50" cy="-63" r="6.5" />
      <path class="helmet" :class="rider.jersey" d="M40 -64A10 10 0 0 1 60 -64Z" />
    </g>
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
}

.sun {
  fill: var(--color-hot);
}

.far {
  fill: var(--color-plum-light);
}

.hill {
  fill: var(--color-lilac);
}

/* Straßenstriche wie unter dem Logo */
.road {
  fill: none;
  stroke: var(--color-plum);
  stroke-width: 7;
  stroke-dasharray: 44 14;
}

.bike {
  fill: none;
  stroke: var(--color-ink);
  stroke-width: 3.5;
  stroke-linejoin: round;
}

.leg,
.arm,
.back {
  fill: none;
  stroke: var(--color-ink);
  stroke-linecap: round;
  stroke-linejoin: round;
}

.leg {
  stroke-width: 7;
}

.arm {
  stroke-width: 5;
}

.back {
  stroke-width: 15;
}

.head {
  fill: var(--color-ink);
}

.back.lilac {
  stroke: var(--color-lilac);
}

.back.light {
  stroke: var(--color-text);
}

.back.plum {
  stroke: var(--color-plum);
}

.helmet.lilac {
  fill: var(--color-lilac);
}

.helmet.light {
  fill: var(--color-text);
}

.helmet.plum {
  fill: var(--color-plum);
}
</style>
