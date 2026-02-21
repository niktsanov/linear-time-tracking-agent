<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { formatDuration } from "~/lib/utils";

const props = defineProps<{
  totalSeconds: number;
  entryCount: number;
  activeTimers: number;
}>();
</script>

<template>
  <div class="grid gap-4 md:grid-cols-3">
    <Card>
      <CardHeader class="pb-2">
        <CardTitle class="text-sm font-medium text-muted-foreground">Total Time</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="text-2xl font-bold">{{ formatDuration(totalSeconds) }}</div>
      </CardContent>
    </Card>
    <Card>
      <CardHeader class="pb-2">
        <CardTitle class="text-sm font-medium text-muted-foreground">Time Entries</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="text-2xl font-bold">{{ entryCount }}</div>
      </CardContent>
    </Card>
    <Card>
      <CardHeader class="pb-2">
        <CardTitle class="text-sm font-medium text-muted-foreground">Active Timers</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="text-2xl font-bold">{{ activeTimers }}</div>
      </CardContent>
    </Card>
  </div>
</template>
