<script setup lang="ts">
import { Badge } from "~/components/ui/badge";
import { formatDuration } from "~/lib/utils";

interface TimeEntry {
  id: string;
  linearIssueId: string;
  issueIdentifier: string | null;
  issueTitle: string | null;
  assigneeId: string;
  assigneeName: string | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  source: "auto" | "manual";
}

defineProps<{
  entries: TimeEntry[];
  showIssue?: boolean;
  showUser?: boolean;
}>();
</script>

<template>
  <div class="overflow-x-auto rounded-lg border">
    <table class="w-full text-sm">
      <thead>
        <tr class="border-b bg-muted/50">
          <th v-if="showIssue" class="px-4 py-3 text-left font-medium">Issue</th>
          <th v-if="showUser" class="px-4 py-3 text-left font-medium">User</th>
          <th class="px-4 py-3 text-left font-medium">Started</th>
          <th class="px-4 py-3 text-left font-medium">Duration</th>
          <th class="px-4 py-3 text-left font-medium">Source</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="entry in entries" :key="entry.id" class="border-b last:border-0">
          <td v-if="showIssue" class="px-4 py-3">
            <NuxtLink
              :to="`/issues/${entry.linearIssueId}`"
              class="text-primary hover:underline"
            >
              {{ entry.issueIdentifier || entry.linearIssueId }}
            </NuxtLink>
            <span v-if="entry.issueTitle" class="ml-2 text-muted-foreground">
              {{ entry.issueTitle }}
            </span>
          </td>
          <td v-if="showUser" class="px-4 py-3">
            <NuxtLink
              :to="`/users/${entry.assigneeId}`"
              class="text-primary hover:underline"
            >
              {{ entry.assigneeName || entry.assigneeId }}
            </NuxtLink>
          </td>
          <td class="px-4 py-3 text-muted-foreground">
            {{ new Date(entry.startedAt).toLocaleString() }}
          </td>
          <td class="px-4 py-3">
            <template v-if="entry.endedAt">
              {{ formatDuration(entry.durationSeconds) }}
            </template>
            <Badge v-else variant="success">Running</Badge>
          </td>
          <td class="px-4 py-3">
            <Badge :variant="entry.source === 'auto' ? 'secondary' : 'outline'">
              {{ entry.source }}
            </Badge>
          </td>
        </tr>
        <tr v-if="entries.length === 0">
          <td :colspan="(showIssue ? 1 : 0) + (showUser ? 1 : 0) + 3" class="px-4 py-8 text-center text-muted-foreground">
            No time entries found.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
