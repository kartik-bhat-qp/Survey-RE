#!/usr/bin/env node
/**
 * No-op stub for local git hooks (post-merge / pre-push).
 * Engagement logging was removed; hooks still call this path, so the
 * script must exist and exit cleanly to avoid "Cannot find module".
 *
 * Usage:
 *   node scripts/record-git-activity.cjs --action push [--range A..B]
 *   node scripts/record-git-activity.cjs --action pull [--range A..B]
 */
process.exit(0);
