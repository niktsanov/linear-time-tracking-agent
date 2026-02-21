<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { formatDuration } from "~/lib/utils";

const route = useRoute();
const userId = route.params.userId as string;

const { data: entriesResponse } = await useFetch("/api/time-entries", {
  query: { assigneeId: userId },
});
const { data: byDay } = await useFetch("/api/time-entries", {
  query: { assigneeId: userId, groupBy: "day" },
});

const entries = computed(() => entriesResponse.value?.data ?? []);
const daySummary = computed(() => (byDay.value?.data as any[]) ?? []);

const userName = computed(
  () => (entries.value[0] as any)?.assigneeName || userId
);
const totalSeconds = computed(() =>
  entries.value.reduce(
    (sum: number, e: any) => sum + (e.durationSeconds ?? 0),
    0
  )
);

const chartLabels = computed(() =>
  daySummary.value
    .slice(0, 14)
    .reverse()
    .map((d: any) => new Date(d.day).toLocaleDateString())
);
const chartData = computed(() =>
  daySummary.value
    .slice(0, 14)
    .reverse()
    .map((d: any) => Number(d.totalSeconds) || 0)
);
</script>

<template>
  <div class="space-y-8">
    <div>
      <NuxtLink to="/" class="text-sm text-muted-foreground hover:text-foreground">
        &larr; Back to Overview
      </NuxtLink>
      <h1 class="mt-2 text-3xl font-bold">{{ userName }}</h1>
      <p class="text-muted-foreground">
        Total: {{ formatDuration(totalSeconds) }} across {{ entries.length }} entries
      </p>
    </div>

    <Card v-if="daySummary.length > 0">
      <CardHeader>
        <CardTitle>Daily Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <TimeChart :labels="chartLabels" :data="chartData" />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>Time Entries</CardTitle>
      </CardHeader>
      <CardContent>
        <EntryTable :entries="(entries as any[])" show-issue />
      </CardContent>
    </Card>
  </div>
</template>
