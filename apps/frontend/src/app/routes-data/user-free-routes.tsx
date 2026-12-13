import { TodayPage } from "@/pages/today/today-page";
import { TasksListPage } from "@/pages/tasks/tasks-list-page";
import { NewTaskPage } from "@/pages/tasks/new-task-page";
import { TaskCardPage } from "@/pages/tasks/task-card-page";
import { HabitsPage } from "@/pages/habits/habits-page";
import { GoalsPage } from "@/pages/goals/goals-page";
import { NewGoalPage } from "@/pages/goals/new-goal-page";
import { GoalDetailsPage } from "@/pages/goals/goal-details-page";
import { HeroPage } from "@/pages/hero/hero-page";
import { SelectHeroPage } from "@/pages/onboarding/select-hero-page";
import { RewardsShopPage } from "@/pages/rewards/rewards-shop-page";
import { NewRewardPage } from "@/pages/rewards/new-reward-page";
import { SoonPage } from "@/pages/backlog/soon-page";
import { SettingsPage } from "@/pages/settings/settings-page";
import { ProPaywallPage } from "@/pages/sub/pro-paywall-page";
import type { TRouterNode } from "@/shared/config/router";
import { workspacePaths as paths } from "@/shared/lib/navigation";

export const userFreeRoutesFullPaths = paths;

export const userFreeRoutes: readonly TRouterNode[] = [
  { path: paths.today, element: <TodayPage /> },
  { path: paths.tasks, element: <TasksListPage /> },
  { path: paths.newTask, element: <NewTaskPage /> },
  { path: paths.task, element: <TaskCardPage /> },
  { path: paths.editTask, element: <TaskCardPage /> },
  { path: paths.habits, element: <HabitsPage /> },
  { path: paths.goals, element: <GoalsPage /> },
  { path: paths.newGoal, element: <NewGoalPage /> },
  { path: paths.goal, element: <GoalDetailsPage /> },
  { path: paths.hero, element: <HeroPage /> },
  { path: paths.heroSelect, element: <SelectHeroPage /> },
  { path: paths.rewards, element: <RewardsShopPage /> },
  { path: paths.newReward, element: <NewRewardPage /> },
  { path: paths.rewardHistory, element: <SoonPage /> },
  { path: paths.party, element: <SoonPage /> },
  { path: paths.achievements, element: <SoonPage /> },
  { path: paths.subscription, element: <ProPaywallPage /> },
  { path: paths.pro, element: <ProPaywallPage /> },
  { path: paths.account, element: <SettingsPage /> },
  { path: paths.notifications, element: <SettingsPage /> },
  { path: paths.subscriptionSettings, element: <SettingsPage /> },
];
