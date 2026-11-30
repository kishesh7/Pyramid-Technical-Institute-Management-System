
"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  dashboardQueryKeys,
  fetchDashboardData,
} from "@/lib/dashboard-data";



type DashboardStat = {
  key: string;
  title: string;
  description: string;
  glowStyle: string;
  cardStyle: string;
  valueStyle: string;
  href?: string;
};

const stats: DashboardStat[] = [
  {
    key: "members",
    title: "Total Members",
    description: "Active registered members",
    glowStyle: "bg-sky-100",
    cardStyle:
      "border-slate-200 bg-white hover:border-sky-200 hover:shadow-[0_12px_30px_rgba(14,165,233,0.10)]",
    valueStyle: "text-slate-900",
  },
  {
    key: "beneficiaries",
    title: "Beneficiaries",
    description: "People receiving support",
    glowStyle: "bg-teal-100",
    cardStyle:
      "border-slate-200 bg-white hover:border-teal-200 hover:shadow-[0_12px_30px_rgba(20,184,166,0.10)]",
    valueStyle: "text-slate-900",
  },
  {
    key: "donors",
    title: "Total Donors",
    description: "Active donor records",
    glowStyle: "bg-green-100",
    cardStyle:
      "border-slate-200 bg-white hover:border-green-200 hover:shadow-[0_12px_30px_rgba(34,197,94,0.10)]",
    valueStyle: "text-slate-900",
  },
  {
    key: "ongoingPrograms",
    title: "Ongoing Programs",
    description: "Currently running training programs",
    glowStyle: "bg-amber-100",
    cardStyle:
      "border-slate-200 bg-white hover:border-amber-200 hover:shadow-[0_12px_30px_rgba(245,158,11,0.10)]",
    valueStyle: "text-slate-900",
  },
  {
    key: "eligibleCertificates",
    title: "Eligible Certificates",
    description: "Completed training awaiting certificates",
    glowStyle: "bg-cyan-100",
    cardStyle:
      "border-slate-200 bg-white hover:border-cyan-200 hover:shadow-[0_12px_30px_rgba(6,182,212,0.10)]",
    valueStyle: "text-slate-900",
    href: "/dashboard/certificates?tab=eligible",
  },
  {
    key: "issuedCertificates",
    title: "Issued Certificates",
    description: "Certificates already issued",
    glowStyle: "bg-pink-100",
    cardStyle:
      "border-slate-200 bg-white hover:border-pink-200 hover:shadow-[0_12px_30px_rgba(236,72,153,0.10)]",
    valueStyle: "text-slate-900",
    href: "/dashboard/certificates?tab=issued",
  },
];

const activities = [
  "Your Pyramid NGO dashboard is ready.",
  "Connect your organization modules to start managing records.",
  "Recent donations and program activities will appear here.",
];

type DashboardSummary = {
  members: number;
  beneficiaries: number;
  donors: number;
  programs: {
    upcoming: number;
    ongoing: number;
    completed: number;
  };
  certificates: {
    eligible: number;
    issued: number;
  };
  donations: {
    currency: string;
    total: string;
    count: number;
  }[];
};

type Enrollment = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  status: string;
  createdAt: string;
  program: {
    id: string;
    name: string;
  };
};

export default function DashboardPage() {
  const summaryQuery = useQuery({
    queryKey: dashboardQueryKeys.summary,
    queryFn: () =>
      fetchDashboardData<{ summary: DashboardSummary }>(
        "/api/dashboard/summary"
      ),
    refetchInterval: 60_000,
  });

  const notificationsQuery = useQuery({
    queryKey: dashboardQueryKeys.notifications,
    queryFn: () =>
      fetchDashboardData<{
        applications: Enrollment[];
        summary: { pending: number };
      }>("/api/enrollments?status=PENDING&page=1&view=dashboard"),
    staleTime: 10_000,
    refetchInterval: 15_000,
  });

  const summary = summaryQuery.data?.summary ?? null;
  const applications = notificationsQuery.data?.applications ?? [];
  const pendingCount = Number(
    notificationsQuery.data?.summary.pending ?? 0
  );

  const summaryLoading = summaryQuery.isPending;

  const summaryError =
    summaryQuery.isError && !summary
      ? "Could not load live organization statistics."
      : "";

  const loadingEnrollments = notificationsQuery.isPending;

  const enrollmentError =
    notificationsQuery.isError && !notificationsQuery.data
      ? "Could not load new enrollment applications."
      : "";

  const statValues: Record<string, number | undefined> = {
    members: summary?.members,
    beneficiaries: summary?.beneficiaries,
    donors: summary?.donors,
    ongoingPrograms: summary?.programs.ongoing,
    eligibleCertificates: summary?.certificates.eligible,
    issuedCertificates: summary?.certificates.issued,
  };

  const programBreakdown = [
    {
      key: "upcoming",
      label: "Upcoming",
      value: summary?.programs.upcoming ?? 0,
      style: "bg-emerald-500",
    },
    {
      key: "ongoing",
      label: "Ongoing",
      value: summary?.programs.ongoing ?? 0,
      style: "bg-orange-500",
    },
    {
      key: "completed",
      label: "Completed",
      value: summary?.programs.completed ?? 0,
      style: "bg-sky-600",
    },
  ];

  const maxProgramCount = Math.max(
    1,
    ...programBreakdown.map((item) => item.value)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      {/* Statistics Cards */}
      <section className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => {
          const card = (
            <div
              className={`group relative isolate flex h-full min-h-37.5 flex-col overflow-hidden rounded-2xl border p-5 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg ${stat.cardStyle}`}
            >
              {/* Subtle background glow */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full opacity-30 blur-3xl transition-opacity duration-300 group-hover:opacity-60 ${stat.glowStyle}`}
              />

              <div className="relative z-10 flex h-full flex-col">
                {/* Statistics content */}
                <div className="mt-auto pt-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {stat.title}
                  </p>

                  <p
                    className={`mt-1 text-3xl font-bold tracking-tight tabular-nums ${stat.valueStyle}`}
                  >
                    {summaryLoading
                      ? "…"
                      : summaryError
                        ? "—"
                        : (statValues[stat.key] ?? 0).toLocaleString()}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {stat.description}
                  </p>
                </div>
              </div>
            </div>
          );

          return stat.href ? (
            <Link
              key={stat.title}
              href={stat.href}
              aria-label={`Open ${stat.title} in Certificate Management`}
              className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              {card}
            </Link>
          ) : (
            <div key={stat.title} className="h-full">
              {card}
            </div>
          );
        })}
      </section>

      {/* New Enrollment Notifications */}
      <section className="overflow-hidden rounded-2xl border border-sky-100/80 bg-white shadow-[0_14px_40px_rgba(14,116,144,0.08)]">

        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold text-slate-800">
                New Enrollment Notifications
              </h2>

              {pendingCount > 0 && (
                <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                  {pendingCount} Pending
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Recently submitted training applications.
            </p>
          </div>

          <Link
            href="/dashboard/enrollments"
            className="inline-flex items-center justify-center rounded-xl bg-[linear-gradient(135deg,#0284c7,#0369a1)] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(2,132,199,0.24)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(2,132,199,0.30)]"
          >
            View All Applications
            <span className="ml-2">→</span>
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {loadingEnrollments ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading enrollment notifications...
            </div>
          ) : enrollmentError ? (
            <div className="p-8 text-center">
              <p className="text-sm text-red-600">
                {enrollmentError}
              </p>

              <button
                type="button"
                onClick={() => void notificationsQuery.refetch()}
                className="mt-3 text-sm font-semibold text-sky-700 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : applications.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl">📭</div>

              <h3 className="mt-3 font-semibold text-slate-700">
                No new applications
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                New pending enrollment applications will appear here.
              </p>
            </div>
          ) : (
            applications.slice(0, 5).map((application) => (
              <div
                key={application.id}
                className="flex flex-col gap-3 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-50 font-bold text-sky-700">
                    {application.fullName.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800">
                      {application.fullName}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {application.program.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {application.phone}
                      {" · "}
                      {new Date(application.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:justify-end">
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                    Pending
                  </span>

                  <Link
                    href="/dashboard/enrollments"
                    className="text-sm font-semibold text-sky-700 hover:text-sky-900"
                  >
                    Review →
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {!loadingEnrollments &&
          !enrollmentError &&
          applications.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
              <p className="text-xs text-slate-500">
                Showing the latest {Math.min(applications.length, 5)} pending
                applications. Automatically refreshes every 15 seconds.
              </p>
            </div>
          )}
      </section>

      {/* Main Dashboard Panels */}
      <section className="grid gap-6 xl:grid-cols-3">

        {/* Organization Overview */}
        <div className="rounded-2xl border border-sky-100/80 bg-white p-6 shadow-[0_14px_40px_rgba(14,116,144,0.08)] xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-800">
                Organization Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your organization's performance at a glance.
              </p>
            </div>

            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
              Dashboard
            </span>
          </div>

          {summaryError ? (
            <div className="mt-6 rounded-xl border border-rose-100 bg-rose-50 p-5">
              <p className="text-sm text-rose-700" role="alert">
                {summaryError}
              </p>

              <button
                className="mt-3 text-sm font-semibold text-rose-800 hover:underline"
                onClick={() => void summaryQuery.refetch()}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : summaryLoading ? (
            <div className="mt-6 rounded-xl border border-sky-100 bg-sky-50/60 p-8 text-center text-sm text-slate-500">
              Loading organization statistics...
            </div>
          ) : (
            <div className="mt-6 grid gap-5 lg:grid-cols-2">

              {/* Program Breakdown */}
              <section className="rounded-xl border border-sky-100 bg-sky-50/50 p-5">
                <h3 className="font-semibold text-slate-800">
                  Training programs by status
                </h3>

                <div className="mt-5 space-y-4">
                  {programBreakdown.map((item) => (
                    <div key={item.key}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="text-slate-600">
                          {item.label}
                        </span>

                        <span className="font-semibold text-slate-800">
                          {item.value.toLocaleString()}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white">
                        <div
                          className={`h-full rounded-full ${item.style}`}
                          style={{
                            width: `${(item.value / maxProgramCount) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Donations */}
              <section className="rounded-xl border border-sky-100 bg-white p-5">
                <h3 className="font-semibold text-slate-800">
                  Donations received
                </h3>

                {summary?.donations.length ? (
                  <div className="mt-4 divide-y divide-slate-100">
                    {summary.donations.map((donation) => (
                      <div
                        className="flex items-center justify-between gap-4 py-3"
                        key={donation.currency}
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {donation.currency}{" "}
                            {Number(donation.total).toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {donation.count.toLocaleString()}{" "}
                            {donation.count === 1 ? "donation" : "donations"}
                          </p>
                        </div>

                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {donation.currency}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">
                    No donations have been recorded yet.
                  </p>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl border border-sky-100/80 bg-white p-6 shadow-[0_14px_40px_rgba(14,116,144,0.08)]">
          <h2 className="font-bold text-slate-800">
            Recent Activity
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Latest organization updates.
          </p>

          <div className="mt-6 space-y-5">
            {activities.map((activity) => (
              <div key={activity} className="flex gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-500" />

                <p className="text-sm leading-6 text-slate-600">
                  {activity}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Information */}
      <section>
        <h2 className="text-lg font-bold text-slate-800">
          Quick Information
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Organization", "Pyramid NGO"],
            ["System", "NGO Management System"],
            ["Account Type", "Administrator"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-sky-100/80 bg-white p-5 shadow-[0_12px_32px_rgba(14,116,144,0.06)]"
            >
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {label}
              </p>

              <p className="mt-2 font-semibold text-slate-800">
                {value}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// function StatIcon({ name }: { name: StatIconName }) {
//   const sharedProps = {
//     className: "h-5 w-5",
//     viewBox: "0 0 24 24",
//     fill: "none",
//     stroke: "currentColor",
//     strokeWidth: 1.7,
//     strokeLinecap: "round" as const,
//     strokeLinejoin: "round" as const,
//     "aria-hidden": true as const,
//   };

//   switch (name) {
//     case "users":
//       return (
//         <svg {...sharedProps}>
//           <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
//           <circle cx="9" cy="7" r="4" />
//           <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
//         </svg>
//       );

//     case "heart":
//       return (
//         <svg {...sharedProps}>
//           <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
//         </svg>
//       );

//     case "dollar":
//       return (
//         <svg {...sharedProps}>
//           <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
//         </svg>
//       );

//     case "clock":
//       return (
//         <svg {...sharedProps}>
//           <circle cx="12" cy="12" r="9" />
//           <path d="M12 7v5l3 2" />
//         </svg>
//       );

//     case "file-check":
//       return (
//         <svg {...sharedProps}>
//           <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
//           <path d="M14 2v6h6M8 15l2.5 2.5L16 12" />
//         </svg>
//       );

//     case "badge-check":
//       return (
//         <svg {...sharedProps}>
//           <circle cx="12" cy="12" r="9" />
//           <path d="m8 12 2.5 2.5L16 9" />
//         </svg>
//       );
//   }
// }
