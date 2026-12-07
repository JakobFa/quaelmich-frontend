<script setup lang="ts">
import { changelog } from '../changelog'
import PageHead from '../components/PageHead.vue'

const dateFormat = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatDate(iso: string): string {
  return dateFormat.format(new Date(`${iso}T00:00:00Z`))
}
</script>

<template>
  <section class="news">
    <PageHead title="Neuigkeiten" motif="halves">
      Das hat sich zuletzt getan. Ideen oder Fehler? Der Feedback-Knopf unten rechts erreicht mich
      direkt.
    </PageHead>

    <article v-for="release in changelog" :key="release.date" class="release">
      <h3 class="date">
        {{ formatDate(release.date) }}
        <small v-if="release.version" class="version">v{{ release.version }}</small>
      </h3>
      <ul>
        <li v-for="change in release.changes" :key="change.title" class="change">
          <span class="mark kind" :class="change.kind === 'Neu' ? 'hot' : 'plum'">{{
            change.kind
          }}</span>
          <div>
            <strong class="title">{{ change.title }}</strong>
            <p class="text">{{ change.text }}</p>
          </div>
        </li>
      </ul>
    </article>
  </section>
</template>

<style scoped>
.news {
  max-width: 680px;
}

.release {
  margin-bottom: 2rem;
  padding-top: 0.8rem;
  border-top: 3px solid var(--color-text);
}

.page-head + .release {
  padding-top: 0;
  border-top: 0;
}

.date {
  display: flex;
  align-items: baseline;
  gap: 0.7rem;
  margin: 0 0 0.6rem;
  font-family: var(--font-heading);
  font-size: 1.3rem;
  font-weight: 400;
}

.version {
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.change {
  display: flex;
  gap: 0.8rem;
  padding: 0.55rem 0;
  border-top: 1px solid var(--color-panel-raised);
}

.kind {
  flex: none;
  align-self: flex-start;
  min-width: 4.4rem;
  text-align: center;
}

.title {
  font-weight: 700;
}

.text {
  margin: 0.15rem 0 0;
  color: var(--color-text-muted);
}
</style>
