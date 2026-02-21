<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { formatDuration } from "~/lib/utils";

const route = useRoute();
const issueId = route.params.issueId as string;

const { data: entriesResponse } = await useFetch("/api/time-entries", {
  query: { linearIssueId: issueId },
});

const entries = computed(() => entriesResponse.value?.data ?? []);

const issueIdentifier = computed(
  () => (entries.value[0] as any)?.issueIdentifier || issueId
);
const issueTitle = computed(
  () => (entries.value[0] as any)?.issueTitle || "Issue"
);
const totalSeconds = computed(() =>
  entries.value.reduce(
    (sum: number, e: any) => sum + (e.durationSeconds ?? 0),
    0
  )
);
const activeTimers = computed(
  () => entries.value.filter((e: any) => !e.endedAt).length
);
</script>

<template>
  <div class="space-y-8">
    <div>
      <NuxtLink to="/" class="text-sm text-muted-foreground hover:text-foreground">
        &larr; Back to Overview
      </NuxtLink>
      <h1 class="mt-2 text-3xl font-bold">{{ issueIdentifier }}</h1>
      <p class="text-lg text-muted-foreground">{{ issueTitle }}</p>
    </div>

    <StatCards
      :total-seconds="totalSeconds"
      :entry-count="entries.length"
      :active-timers="activeTimers"
    />

    <Card>
      <CardHeader>
        <CardTitle>Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <EntryTable :entries="(entries as any[])" show-user />
      </CardContent>
    </Card>
  </div>
</template>
