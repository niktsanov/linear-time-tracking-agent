<template>
  <div class="min-h-screen bg-background">
    <header class="border-b">
      <div class="container mx-auto flex items-center justify-between px-4 py-4">
        <NuxtLink to="/" class="text-xl font-bold">Linear Time Tracker</NuxtLink>
        <nav class="flex gap-4 text-sm text-muted-foreground">
          <NuxtLink to="/" class="hover:text-foreground">Overview</NuxtLink>
        </nav>
      </div>
    </header>
    <main class="container mx-auto px-4 py-8">
      <NuxtPage />
    </main>
  </div>
</template>
