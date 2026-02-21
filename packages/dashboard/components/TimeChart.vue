<script setup lang="ts">
import { Bar } from "vue-chartjs";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip);

const props = defineProps<{
  labels: string[];
  data: number[];
  title?: string;
}>();

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      label: "Hours",
      data: props.data.map((s) => +(s / 3600).toFixed(2)),
      backgroundColor: "hsl(222.2 47.4% 11.2% / 0.8)",
      borderRadius: 4,
    },
  ],
}));

const chartOptions = {
  responsive: true,
  plugins: {
    title: {
      display: !!props.title,
      text: props.title,
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      title: {
        display: true,
        text: "Hours",
      },
    },
  },
};
</script>

<template>
  <div>
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>
