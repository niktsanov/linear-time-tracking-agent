<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { formatDuration } from "~/lib/utils";

const { data: entriesResponse } = await useFetch("/api/time-entries");
const { data: byIssue } = await useFetch("/api/time-entries", {
  query: { groupBy: "issue" },
});
const { data: byUser } = await useFetch("/api/time-entries", {
  query: { groupBy: "user" },
});
const { data: byDay } = await useFetch("/api/time-entries", {
  query: { groupBy: "day" },
});

const entries = computed(() => entriesResponse.value?.data ?? []);
const issueSummary = computed(() => (byIssue.value?.data as any[]) ?? []);
const userSummary = computed(() => (byUser.value?.data as any[]) ?? []);
const daySummary = computed(() => (byDay.value?.data as any[]) ?? []);

const totalSeconds = computed(() =>
  entries.value.reduce(
    (sum: number, e: any) => sum + (e.durationSeconds ?? 0),
    0
  )
);
const activeTimers = computed(
  () => entries.value.filter((e: any) => !e.endedAt).length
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
    <h1 class="text-3xl font-bold">Overview</h1>

    <StatCards
      :total-seconds="totalSeconds"
      :entry-count="entries.length"
      :active-timers="activeTimers"
    />

    <Card v-if="daySummary.length > 0">
      <CardHeader>
        <CardTitle>Daily Time (Last 14 Days)</CardTitle>
      </CardHeader>
      <CardContent>
        <TimeChart :labels="chartLabels" :data="chartData" />
      </CardContent>
    </Card>

    <div class="grid gap-8 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Top Issues by Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="space-y-3">
            <div
              v-for="issue in issueSummary.slice(0, 10)"
              :key="issue.linearIssueId"
              class="flex items-center justify-between"
            >
              <NuxtLink
                :to="`/issues/${issue.linearIssueId}`"
                class="text-sm text-primary hover:underline"
              >
                {{ issue.issueIdentifier || issue.linearIssueId }}
                <span v-if="issue.issueTitle" class="ml-1 text-muted-foreground">
                  {{ issue.issueTitle }}
                </span>
              </NuxtLink>
              <span class="text-sm font-medium">
                {{ formatDuration(Number(issue.totalSeconds)) }}
              </span>
            </div>
            <p v-if="issueSummary.length === 0" class="text-sm text-muted-foreground">
              No data yet.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Users by Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="space-y-3">
            <div
              v-for="user in userSummary.slice(0, 10)"
              :key="user.assigneeId"
              class="flex items-center justify-between"
            >
              <NuxtLink
                :to="`/users/${user.assigneeId}`"
                class="text-sm text-primary hover:underline"
              >
                {{ user.assigneeName || user.assigneeId }}
              </NuxtLink>
              <span class="text-sm font-medium">
                {{ formatDuration(Number(user.totalSeconds)) }}
              </span>
            </div>
            <p v-if="userSummary.length === 0" class="text-sm text-muted-foreground">
              No data yet.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader>
        <CardTitle>Recent Time Entries</CardTitle>
      </CardHeader>
      <CardContent>
        <EntryTable :entries="(entries as any[])" show-issue show-user />
      </CardContent>
    </Card>
  </div>
</template>
