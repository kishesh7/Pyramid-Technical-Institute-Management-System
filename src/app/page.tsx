"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AnimatedNumber,
  BrandMark,
  GalleryCard,
  SectionHeading,
  SiteHeader,
  TrainingCard,
  type GalleryItem,
  type TrainingCategory,
  type TrainingProgram,
  type TrainingTab,
} from "@/components/SiteComponents";

const trainingTabs: { id: TrainingTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "completed", label: "Completed" },
];

const categoryStyles: Record<TrainingCategory, { badge: string; accent: string }> = {
  Technology: {
    badge: "bg-sky-100 text-sky-800",
    accent: "from-sky-500 to-teal-500",
  },
  Healthcare: {
    badge: "bg-emerald-100 text-emerald-700",
    accent: "from-emerald-500 to-teal-500",
  },
  Vocational: {
    badge: "bg-orange-100 text-orange-700",
    accent: "from-orange-500 to-amber-500",
  },
  Business: {
    badge: "bg-violet-100 text-violet-700",
    accent: "from-violet-500 to-rose-500",
  },
};

const partnerStyles = [
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-800",
  "bg-amber-100 text-amber-800",
  "bg-pink-100 text-pink-800",
  "bg-violet-100 text-violet-800",
  "bg-sky-100 text-sky-800",
  "bg-green-100 text-green-800",
  "bg-orange-100 text-orange-800",
  "bg-sky-50 text-sky-800",
  "bg-teal-100 text-teal-800",
  "bg-yellow-100 text-yellow-800",
  "bg-purple-100 text-purple-800",
];

const impactStats = [
  { icon: "🎓", target: 1800, suffix: "+", label: "Trained & Certified Graduates since 2010", accent: "from-sky-500 to-teal-500" },
  { icon: "👸🏻", target: 64, suffix: "%", label: "Women & Girls trained across all programs", accent: "from-rose-500 to-amber-500" },
  { icon: "💼", target: 98, suffix: "%", label: "Employment or self-employment placement rate", accent: "from-emerald-500 to-sky-500" },
  { icon: "🏘️", target: 40, suffix: "+", label: "Villages and wards reached in Sunsari", accent: "from-violet-500 to-rose-500" },
  { icon: "📚", target: 24, suffix: "", label: "Distinct training programs offered", accent: "from-amber-500 to-orange-500" },
  { icon: "🤝", target: 14, suffix: "", label: "National & international partner organizations", accent: "from-teal-500 to-emerald-500" },
  { icon: "🌱", target: 320, suffix: "+", label: "Small businesses started by graduates", accent: "from-sky-700 to-violet-500" },
  { icon: "🏆", target: 15, suffix: "", label: "Awards & recognitions from national bodies", accent: "from-orange-500 to-rose-500" },
];

const siteLinks = [
  { href: "#about", label: "About" },
  { href: "#trainings", label: "Programs" },
  { href: "/training-application", label: "Training Application" },
  { href: "#supporters", label: "Partners" },
  { href: "#impact", label: "Impact" },
  { href: "#contact", label: "Contact" },
];

const contactDetails: { icon: string; title: string; description: ReactNode }[] = [
  { icon: "📍", title: "Our Location", description: <>Itahari-9, Pragati Chowk<br />Sunsari, Koshi Province, Nepal</> },
  { icon: "📞", title: "Phone & WhatsApp", description: <>025-588526 (Office)<br />+977 98000993921 (WhatsApp)</> },
  { icon: "✉️", title: "Email", description: <>info@pyramidtechnical.org.np<br />admission@pyramidtechnical.org.np</> },
  { icon: "🕐", title: "Office Hours", description: <>Sunday – Friday: 9:00 AM – 5:00 PM<br />Saturday: Closed</> },
];
type ApiProgram = {
  id: string;
  name: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  trainingStatus: "UPCOMING" | "ONGOING" | "COMPLETED";
};

const statusToTrainingTab: Record<ApiProgram["trainingStatus"], TrainingTab> = {
  UPCOMING: "upcoming",
  ONGOING: "ongoing",
  COMPLETED: "completed",
};

function getProgramCategory(name: string): TrainingCategory {
  const normalizedName = name.toLowerCase();

  if (["health", "nursing", "pharmacy"].some((term) => normalizedName.includes(term))) {
    return "Healthcare";
  }
  if (["computer", "network", "digital", "mobile", "graphic", "solar", "electrical"].some((term) => normalizedName.includes(term))) {
    return "Technology";
  }
  if (["business", "e-commerce", "cooperative", "accounting"].some((term) => normalizedName.includes(term))) {
    return "Business";
  }
  return "Vocational";
}

function toTrainingProgram(program: ApiProgram): TrainingProgram {
  const details = [
    program.startDate &&
      `Starts: ${new Date(program.startDate).toLocaleDateString()}`,
    program.endDate &&
      `Ends: ${new Date(program.endDate).toLocaleDateString()}`,
  ].filter((detail): detail is string => Boolean(detail));

  return {
    id: program.id,
    title: program.name,
    category: getProgramCategory(program.name),
    description: program.description || "Program details will be announced soon.",
    details: details.length > 0 ? details : ["Schedule to be announced."],
    seats: program.trainingStatus === "UPCOMING" ? "Open for applications" : undefined,
    footer:
      program.trainingStatus === "COMPLETED"
        ? "Training completed"
        : program.trainingStatus === "ONGOING"
          ? "Currently running"
          : "Open for applications",
  };
}

type ApiPartner = {
  id: string;
  name: string;
  mark: string;
  type: string;
  since: string;
};

type PublicDonor = {
  id: string;
  name: string;
  organizationName: string | null;
  imageUrl: string | null;
};

export default function HomePage() {
  
  const [activeTab, setActiveTab] = useState<TrainingTab>("upcoming");
  const [menuOpen, setMenuOpen] = useState(false);
  const [noticeTickerVisible, setNoticeTickerVisible] = useState(false);
  const [toast, setToast] = useState("");
  const [impactVisible, setImpactVisible] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const impactRef = useRef<HTMLElement | null>(null);
  const [apiPrograms, setApiPrograms] = useState<ApiProgram[]>([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [programsError, setProgramsError] = useState("");
  const [partners, setPartners] = useState<ApiPartner[]>([]);
  const [partnersLoading, setPartnersLoading] = useState(true);
  const [partnersError, setPartnersError] = useState("");
  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [donorsLoading, setDonorsLoading] = useState(true);
  const [donorsError, setDonorsError] = useState("");
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryError, setGalleryError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  };
  useEffect(() => {
    let active = true;

    const loadPrograms = async () => {
      try {
        const response = await fetch("/api/programs", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.programs)) {
          throw new Error(result.message || "Unable to load programs.");
        }

        if (active) {
          setApiPrograms(result.programs);
          setProgramsError("");
        }
      } catch (error) {
        console.error("Program loading error:", error);
        if (active) {
          setProgramsError("Unable to load training programs. Retrying automatically.");
        }
      } finally {
        if (active) setProgramsLoading(false);
      }
    };

    void loadPrograms();
    const interval = window.setInterval(() => {
      void loadPrograms();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadGallery = async () => {
      try {
        const response = await fetch("/api/gallery", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.images)) {
          throw new Error(result.message || "Unable to load gallery.");
        }

        if (active) {
          setGalleryItems(
            result.images.map(
              (image: { imageUrl: string; title: string; subtitle: string }) => ({
                src: image.imageUrl,
                title: image.title,
                subtitle: image.subtitle,
              }),
            ),
          );
          setGalleryError("");
        }
      } catch (error) {
        console.error("Gallery loading error:", error);
        if (active) {
          setGalleryError("Unable to load gallery photos. Please try again later.");
        }
      } finally {
        if (active) setGalleryLoading(false);
      }
    };

    void loadGallery();
    return () => {
      active = false;
    };
  }, []);

useEffect(() => {
  const loadDonors = async () => {
    try {
      const response = await fetch("/api/public/donors", { cache: "no-store" });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load donors.");
      }

      setDonors(result.donors);
    } catch (error) {
      console.error("Donor loading error:", error);
      setDonorsError("Unable to load our donors. Please refresh the page.");
    } finally {
      setDonorsLoading(false);
    }
  };

  void loadDonors();
}, []);

  useEffect(() => {
    const loadPartners = async () => {
      try {
        const response = await fetch("/api/partners", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load partners.");
        }

        setPartners(result.partners);
      } catch (error) {
        console.error("Partner loading error:", error);
        setPartnersError("Unable to load our partners. Please refresh the page.");
      } finally {
        setPartnersLoading(false);
      }
    };

    void loadPartners();
  }, []);

  useEffect(() => {
    const section = impactRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setImpactVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const programsForTab = apiPrograms
    .filter((program) => statusToTrainingTab[program.trainingStatus] === activeTab)
    .slice(0, activeTab === "upcoming" ? 6 : undefined)
    .map(toTrainingProgram);
  const availablePrograms = apiPrograms.filter(
    (program) => program.trainingStatus !== "COMPLETED",
  );

  const submitEnrollment = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();

  if (isSubmitting) return;

  const form = event.currentTarget;
  const data = new FormData(form);

  const fullName = String(data.get("name") ?? "").trim();
  const age = Number(data.get("age"));
  const phone = String(data.get("phone") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  const programId = String(data.get("program") ?? "").trim();
  const educationLevel = String(data.get("education") ?? "").trim();
  const gender = String(data.get("gender") ?? "").trim();
  const address = String(data.get("address") ?? "").trim();
  const motivation = String(data.get("motivation") ?? "").trim();
  const citizenship = data.get("citizenship");
  const passportPhoto = data.get("passportPhoto");

  if (
    !fullName ||
    !phone ||
    !programId ||
    !address ||
    !(citizenship instanceof File) ||
    citizenship.size === 0 ||
    !(passportPhoto instanceof File) ||
    passportPhoto.size === 0
  ) {
    showToast("⚠️ Please fill in all required fields.");
    return;
  }

  if (citizenship.size > 5 * 1024 * 1024 || passportPhoto.size > 5 * 1024 * 1024) {
    showToast("⚠️ Each uploaded file must be 5 MB or smaller.");
    return;
  }

  if (!["image/jpeg", "image/png"].includes(passportPhoto.type)) {
    showToast("⚠️ Passport-size photo must be a JPG or PNG image.");
    return;
  }

  if (!Number.isInteger(age) || age < 1 || age > 120) {
    showToast("⚠️ Please enter a valid age.");
    return;
  }

  setIsSubmitting(true);

  try {
    const response = await fetch("/api/enrollments", {
      method: "POST",
      body: data,
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to submit your application."
      );
    }

    form.reset();
    showToast("✅ Application submitted successfully!");

  } catch (error) {
    console.error("Enrollment submission error:", error);

    showToast(
      error instanceof Error
        ? `⚠️ ${error.message}`
        : "⚠️ Something went wrong. Please try again."
    );
  } finally {
    setIsSubmitting(false);
  }
};

  const submitContact = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const requiredFields = ["name", "contact", "message"];
    if (requiredFields.some((field) => !String(data.get(field) ?? "").trim())) {
      showToast("⚠️ Please fill in all fields.");
      return;
    }
    showToast("✅ Message sent! We'll get back to you soon.");
    form.reset();
  };

  return (
    <main className="overflow-hidden bg-white text-slate-900">
      <SiteHeader
        links={siteLinks}
        menuOpen={menuOpen}
        tickerVisible={noticeTickerVisible}
        onMenuToggle={() => setMenuOpen((open) => !open)}
        onNavigate={() => setMenuOpen(false)}
        onTickerVisibilityChange={setNoticeTickerVisible}
      />

     
<section
  id="hero"
  className={`relative isolate min-h-[780px] scroll-mt-20 overflow-hidden bg-[linear-gradient(145deg,#ffffff_0%,#f8fcff_40%,#f0f9ff_75%,#ffffff_100%)] ${noticeTickerVisible ? "pt-36 sm:pt-40 lg:min-h-[760px] lg:pt-36" : "pt-28 sm:pt-32 lg:min-h-[760px] lg:pt-32"}`}
>
  {/* Original background decorations */}
  <div className="pointer-events-none absolute -right-20 -top-28 -z-10 h-136 w-136 rounded-full bg-sky-400/20 blur-3xl" />

  <div className="pointer-events-none absolute -bottom-24 -left-20 -z-10 h-96 w-96 rounded-full bg-teal-500/15 blur-3xl" />

  <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,#0ea5e9_1.5px,transparent_1.5px)] bg-size-[32px_32px] opacity-[0.035]" />

  <div className="relative mx-auto grid min-h-[850px] w-full max-w-[1440px] items-start gap-12 px-5 pb-12 pt-10 sm:items-center sm:px-8 sm:pt-10 lg:min-h-[760px] lg:grid-cols-[0.95fr_1.05fr] lg:gap-8 lg:px-12 lg:pb-16 lg:pt-0">

    {/* RIGHT IMAGE */}
    <div className="absolute inset-0 z-0 h-full w-full overflow-hidden lg:relative lg:inset-auto lg:order-2 lg:mx-auto lg:h-auto lg:max-w-2xl lg:overflow-visible">

      {/* Main image */}
      <div className="absolute inset-0 overflow-hidden lg:relative lg:h-[610px] lg:rounded-[2rem]">

        <img
          src="/gallery/pyramid3.png"
          alt="Students learning vocational and computer skills at Pyramid Technical Institute"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Mobile overlay: original light blue background remains visible */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#eaf7ff]/95 via-[#eaf7ff]/80 to-[#e8f8f8]/60 lg:hidden" />

        {/* Desktop overlay */}
        <div className="absolute inset-0 hidden bg-gradient-to-t from-slate-950/65 via-transparent to-slate-900/5 lg:block" />

        {/* Desktop image caption */}
        <div className="absolute bottom-0 left-0 hidden max-w-lg p-9 lg:block">

          <h2 className="mt-5 text-3xl font-bold leading-tight text-white">
            Empowering youth through quality education and practical skills
          </h2>

          <p className="mt-3 max-w-md text-sm leading-6 text-white/85">
            Creating opportunities for individuals and communities
            through vocational training and skill development.
          </p>

        </div>

      </div>

      {/* Floating training card - desktop only */}
      <div className="absolute -left-8 top-12 hidden max-w-[245px] rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xl shadow-slate-900/10 backdrop-blur-xl lg:block">

        <div className="flex items-center gap-3">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-xl">
            🎓
          </div>

          <div>
            <p className="text-sm font-bold text-slate-900">
              CTEVT Affiliated
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Practical vocational training
            </p>
          </div>

        </div>

      </div>

      {/* Floating placement card - desktop only */}
      <div className="absolute -bottom-6 right-8 hidden rounded-2xl border border-white/80 bg-white/95 p-5 shadow-xl shadow-slate-900/10 backdrop-blur-xl lg:block">

        <div className="flex items-center gap-3">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50">

            <svg
              className="h-6 w-6 text-teal-700"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M3 12l5 5L21 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>

          </div>

          <div>
            <p className="text-sm font-bold text-slate-900">
              Skills to Employment
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Building a brighter future
            </p>
          </div>

        </div>

      </div>

    </div>

    {/* LEFT CONTENT */}
    <div className="relative z-10 lg:order-1 lg:py-10">

      {/* Animated NGO badge */}
      <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-sky-200 bg-sky-50/90 px-4 py-2 text-xs font-semibold tracking-wide text-sky-800 shadow-sm shadow-sky-900/5 backdrop-blur-sm">

        <span className="relative flex h-2.5 w-2.5 shrink-0">

          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />

          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal-500" />

        </span>

        <span>
          Registered NGO
          <span className="mx-2 text-sky-300">·</span>
          Itahari, Sunsari
        </span>

      </div>

      {/* Main heading */}
      <h1 className="max-w-2xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl lg:text-[68px]">

        Building Skills,
        <br />

        <span className="bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
          Transforming
        </span>

        <br />

        Communities

      </h1>

      {/* Description */}
      <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
        Pyramid Technical Institute empowers youth across Nepal
        with quality CTEVT-affiliated vocational training. We bridge
        the gap between skills and opportunity for a brighter Nepal.
      </p>

      {/* Action buttons */}
      <div className="mt-9 flex flex-wrap items-center gap-4">

        <a
          href="#trainings"
          className="group inline-flex items-center gap-3 rounded-xl bg-sky-700 px-7 py-4 text-sm font-bold text-white shadow-lg shadow-sky-700/20 transition-all hover:-translate-y-1 hover:bg-sky-800 hover:shadow-xl"
        >
          Explore Programs

          <span className="transition-transform group-hover:translate-x-1">
            →
          </span>

        </a>

        <a
          href="#register"
          className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white/90 px-7 py-4 text-sm font-semibold text-slate-800 transition-all hover:border-sky-300 hover:bg-sky-50"
        >
          Register Today
        </a>

      </div>

      {/* Statistics */}
      <div className="mt-8 grid max-w-xl grid-cols-2 gap-3 sm:mt-12 sm:gap-x-6 sm:gap-y-6 sm:border-t sm:border-sky-300/50 sm:pt-8 sm:grid-cols-4">

        {[
          ["1,800+", "Graduates"],
          ["24", "Programs"],
          ["14+", "Partner NGOs"],
          ["98%", "Placement Rate"],
        ].map(([value, label]) => (

          <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-md shadow-sky-900/5 backdrop-blur-sm sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none" key={label}>

            <div className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {value}
            </div>

            <div className="mt-1.5 text-xs font-medium text-slate-500">
              {label}
            </div>

          </div>
        ))}

      </div>

    </div>

  </div>

  {/* Bottom decorative wave */}
  <svg
    className="pointer-events-none absolute bottom-0 left-0 z-20 h-12 w-full"
    viewBox="0 0 1440 60"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M0,40 C360,0 1080,80 1440,20 L1440,60 L0,60 Z"
      fill="#0A4D57"
    />
  </svg>
</section>



      <section className="bg-linear-to-r from-sky-600 via-sky-800 to-teal-700" aria-label="Institute statistics">
        <div className="mx-auto grid max-w-7xl grid-cols-2 px-5 sm:px-8 lg:grid-cols-4 lg:px-12">
          {[
            ["", "1,842", "Total Graduates"],
            ["", "64%", "Women Trained"],
            ["", "40+", "Villages Reached"],
            ["", "320+", "Businesses Started"],
          ].map(([icon, value, label], index) => (
            <div className={`px-3 py-7 text-center sm:px-6 sm:py-9 ${index % 2 === 0 ? "border-r border-white/15 lg:border-r" : "lg:border-r lg:border-white/15"} ${index > 1 ? "border-t border-white/15 lg:border-t-0" : ""} ${index === 3 ? "lg:border-r-0" : ""}`} key={label}>
              <div className="mb-2 text-2xl">{icon}</div>
              <div className="font-display text-3xl font-bold leading-none text-white sm:text-4xl">{value}</div>
              <div className="mt-2 text-xs font-medium text-white/70 sm:text-sm">{label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="scroll-mt-28 bg-slate-50 px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="about">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Who We Are" title={<>Empowering Communities<br className="hidden sm:block" /> Through Technical Education</>} />
          <div className="mt-11 grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-sky-600 via-sky-800 to-teal-700 p-7 text-white shadow-xl sm:p-10">
                <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
                <h3 className="relative font-display text-2xl font-bold">Pyramid Technical Institute</h3>
                <p className="relative mb-7 mt-2 text-sm leading-6 text-white/70">Registered under Social Welfare Council, Nepal · Reg. No: 107615/069/070</p>
                <div className="relative mb-7 flex flex-wrap gap-2">
                  {["CTEVT Affiliated", "ISO Certified", "SWC Registered", "Est. 2010"].map((item) => (
                    <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-semibold" key={item}>{item}</span>
                  ))}
                </div>
                <div className="relative grid grid-cols-3 gap-3">
                  {[["14+", "Years Active"], ["24", "Programs"], ["98%", "Placement"]].map(([value, label]) => (
                    <div className="rounded-xl bg-white/10 p-3 text-center" key={label}>
                      <div className="font-display text-2xl font-bold">{value}</div>
                      <div className="mt-1 text-[10px] text-white/65">{label}</div>
                    </div>
                  ))}
                </div>
                <svg className="relative mt-7 w-full opacity-30" viewBox="0 0 300 80" aria-hidden="true">
                  <polygon points="150,10 200,70 100,70" fill="none" stroke="white" strokeWidth="1.5" />
                  <polygon points="150,22 190,70 110,70" fill="none" stroke="white" strokeWidth="1" />
                  <polygon points="150,34 180,70 120,70" fill="none" stroke="white" strokeWidth=".7" />
                  <circle cx="150" cy="10" r="3" fill="white" />
                </svg>
              </div>
              <div className="absolute -bottom-5 right-2 rounded-2xl border border-sky-100 bg-white px-6 py-4 text-center shadow-xl sm:-right-4">
                <div className="bg-linear-to-r from-amber-500 to-rose-500 bg-clip-text font-display text-3xl font-bold text-transparent">98%</div>
                <div className="text-[11px] font-semibold text-slate-500">Placement Rate</div>
              </div>
            </div>
            <div>
              <p className="mb-4 text-[15px] leading-7 text-slate-600">
                Pyramid Technical Institute (PTI) is a non-governmental organization committed to reducing unemployment and enhancing livelihood opportunities in the Sunsari district of koshi Province, Nepal.
              </p>
              <p className="text-[15px] leading-7 text-slate-600">
                Founded in 2011, we deliver CTEVT-affiliated technical and vocational training to youth, women, and marginalized communities — equipping them with skills for dignified careers and sustainable livelihoods.
              </p>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {[
                  ["🎯", "Our Mission", "Deliver accessible, quality technical education to build a skilled workforce in eastern Nepal.", "bg-sky-100"],
                  ["🌱", "Our Vision", "A self-reliant community where every individual has skills to lead a dignified life.", "bg-emerald-100"],
                  ["🤝", "Inclusivity", "Special focus on women, Dalit, Janajati, and marginalized youth for equitable access.", "bg-violet-100"],
                  ["🏆", "Quality", "Industry-aligned, practical hands-on training with CTEVT-certified instructors.", "bg-amber-100"],
                ].map(([icon, title, description, iconStyle]) => (
                  <article className="rounded-2xl border border-sky-100 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-100" key={title}>
                    <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-xl ${iconStyle}`}>{icon}</div>
                    <h3 className="mb-1 text-sm font-bold text-slate-900">{title}</h3>
                    <p className="text-xs leading-5 text-slate-500">{description}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="scroll-mt-28 px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="trainings">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Our Programs"
            title="Training Programs"
            description="Comprehensive vocational and technical training programs designed to meet real market demands."
          />
          <div className="mt-8 inline-flex max-w-full gap-1 rounded-xl border border-sky-100 bg-sky-50 p-1">
            {trainingTabs.map((tab) => (
              <button
                aria-pressed={activeTab === tab.id}
                className={`rounded-lg px-4 py-2.5 text-xs font-semibold transition sm:px-6 sm:text-sm ${activeTab === tab.id ? "bg-linear-to-r from-sky-600 to-sky-800 text-white shadow-md shadow-sky-700/20" : "text-slate-500 hover:text-sky-800"}`}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {programsLoading ? (
              <p className="text-sm text-slate-500">Loading training programs...</p>
            ) : programsError ? (
              <p className="text-sm text-red-600" role="status">{programsError}</p>
            ) : programsForTab.length === 0 ? (
              <p className="text-sm text-slate-500">
                No {activeTab} training programs are currently available.
              </p>
            ) : (
              programsForTab.map((program) => (
                <TrainingCard
                  categoryStyles={categoryStyles}
                  key={program.id}
                  program={program}
                  tab={activeTab}
                />
              ))
            )}
          </div>
        </div>
      </section>

      <section className="relative scroll-mt-28 overflow-hidden bg-linear-to-br from-sky-900 via-sky-800 to-teal-700 px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="register">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-white/5" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Enroll Today"
            title="Register for a Program"
            description="Fill out the form and our team will contact you within 24 hours to confirm your enrollment."
            light
          />
          <div className="mt-10 grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
            <form className="rounded-3xl border border-white/20 bg-white/10 p-6 shadow-xl backdrop-blur-lg sm:p-8" onSubmit={submitEnrollment}>
              <h3 className="mb-6 font-display text-2xl font-bold text-white">Enrollment Application</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-white/75">Full Name *
                  <input aria-required="true" className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/60" name="name" placeholder="Your full name" />
                </label>
                <label className="block text-xs font-semibold text-white/75">Age *
                  <input className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/60" name="age" placeholder="Your age" type="number" />
                </label>
                <label className="block text-xs font-semibold text-white/75">Phone Number *
                  <input aria-required="true" className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/60" name="phone" placeholder="+977 98xxxxxxxx" type="tel" />
                </label>
                <label className="block text-xs font-semibold text-white/75">Email Address
                  <input className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/60" name="email" placeholder="your@email.com" type="email" />
                </label>
              </div>
              <label className="mt-4 block text-xs font-semibold text-white/75">Select Training Program *
              <select aria-required="true"  required className="mt-2 w-full rounded-xl border border-white/20 bg-sky-900 px-4 py-3 text-sm text-white outline-none focus:border-white/60" defaultValue="" name="program" disabled={programsLoading || availablePrograms.length === 0}
                       ><option className="bg-white text-slate-900" value="">{programsLoading? "Loading programs...": availablePrograms.length === 0  ? "No programs available"  : "-- Choose a Program --"}</option>

                  {availablePrograms.map((program) => (
                           <option className="bg-white text-slate-900" key={program.id} value={program.id}>
                               {program.name}
                            </option>
                        ))}
              </select>


              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-white/75">Education Level
                  <select className="mt-2 w-full rounded-xl border border-white/20 bg-sky-900 px-4 py-3 text-sm text-white outline-none focus:border-white/60" defaultValue="Below SLC/SEE" name="education">
                    {["Below SLC/SEE", "SLC/SEE Pass", "10+2 / Intermediate", "Bachelor's"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-white/75">Gender
                  <select className="mt-2 w-full rounded-xl border border-white/20 bg-sky-900 px-4 py-3 text-sm text-white outline-none focus:border-white/60" defaultValue="Female" name="gender">
                    {["Female", "Male", "Other"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
              </div>
              <label className="mt-4 block text-xs font-semibold text-white/75">Address *
                <input aria-required="true" className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/60" name="address" placeholder="e.g., Itahari-4, Sunsari" />
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-white/75">Citizenship / Passport Document *
                  <input
                    aria-required="true"
                    accept="image/jpeg,image/png,application/pdf"
                    className="mt-2 block w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs text-white file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold file:text-sky-900"
                    name="citizenship"
                    required
                    type="file"
                  />
                  <span className="mt-1 block text-[10px] text-white/50">JPG, PNG or PDF · Maximum 5 MB</span>
                </label>
                <label className="block text-xs font-semibold text-white/75">Passport-size Photo *
                  <input
                    aria-required="true"
                    accept="image/jpeg,image/png"
                    className="mt-2 block w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs text-white file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold file:text-sky-900"
                    name="passportPhoto"
                    required
                    type="file"
                  />
                  <span className="mt-1 block text-[10px] text-white/50">JPG or PNG · Maximum 5 MB</span>
                </label>
              </div>
              <label className="mt-4 block text-xs font-semibold text-white/75">Why do you want to join?
                <textarea className="mt-2 w-full resize-y rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/60" name="motivation" placeholder="Tell us about your motivation..." rows={3} />
              </label>
              <button className="mt-5 w-full rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-sky-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={isSubmitting || programsLoading || availablePrograms.length === 0}>  {isSubmitting ? "Submitting Application..." : "Submit Application →"}
              </button>
           </form>

            <div className="text-white">
              <h3 className="mb-7 font-display text-2xl font-bold">How to Enroll</h3>
              {[
                ["Submit Application", "Fill out the online form or visit our Itahari office with your citizenship copy and 2 passport photos."],
                ["Orientation Interview", "Attend a brief orientation where our team explains program details, schedule, and requirements."],
                ["Fee & Documentation", "Complete formalities. Many programs are fully subsidized for eligible candidates through partner NGO funding."],
                ["Begin Training", "Start on the batch date. Receive materials, toolkit (select programs), and daily stipend if eligible."],
              ].map(([title, description], index) => (
                <div className="mb-6 flex gap-4" key={title}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 font-display font-bold">{index + 1}</span>
                  <div>
                    <h4 className="mb-1 text-sm font-bold">{title}</h4>
                    <p className="text-sm leading-6 text-white/65">{description}</p>
                  </div>
                </div>
              ))}
              <div className="rounded-2xl border border-white/20 bg-white/10 p-5 text-sm leading-6 text-white/75">
                <strong className="text-amber-300">📌 Free Programs Available:</strong> Several programs are free or heavily subsidized for women, Dalit, Janajati, persons with disabilities, and economically disadvantaged youth through our partner organizations.
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  ["Office Hours", "Sun – Fri", "9:00 AM – 5:00 PM"],
                  ["Helpline", "025-588526", "+977 985-2089707"],
                ].map(([label, line1, line2]) => (
                  <div className="rounded-xl border border-white/15 bg-white/10 p-4" key={label}>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-white/50">{label}</div>
                    <div className="text-sm font-bold">{line1}</div>
                    <div className="text-xs text-white/60">{line2}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="scroll-mt-28 bg-slate-50 px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="supporters">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Our Partners"
            title="Supported by Leading Organizations"
            description="Our programs are made possible through support of national and international NGOs, government bodies, and development partners."
          />
          {partnersLoading ? (
            <p className="mt-10 text-center text-sm text-slate-500">Loading partners...</p>
          ) : partnersError ? (
            <p className="mt-10 text-center text-sm text-rose-700">{partnersError}</p>
          ) : partners.length === 0 ? (
            <p className="mt-10 text-center text-sm text-slate-500">Partner information will be added soon.</p>
          ) : (
            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {partners.map((partner, index) => (
                <article className="rounded-2xl border border-sky-100 bg-white px-4 py-6 text-center transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-100 sm:px-5" key={partner.id}>
                  <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full font-display text-base font-bold ${partnerStyles[index % partnerStyles.length]}`}>{partner.mark}</div>
                  <h3 className="mb-1 text-sm font-bold text-slate-900">{partner.name}</h3>
                  <p className="mb-3 text-xs text-slate-500">{partner.type}</p>
                  <p className="text-[10px] font-bold tracking-wide text-sky-800">{partner.since}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        className="relative scroll-mt-28 overflow-hidden bg-[linear-gradient(145deg,#eaf7ff,#e0f4fd,#ccfbf1)] px-5 py-16 sm:px-8 sm:py-20 lg:px-12"
        id="impact"
        ref={impactRef}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading eyebrow="Our Impact" title="Numbers That Define Our Work" />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {impactStats.map((stat) => (
              <article className="overflow-hidden rounded-2xl border border-sky-100 bg-white text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-100" key={stat.label}>
                <div className={`h-1 bg-linear-to-r ${stat.accent}`} />
                <div className="px-5 py-6">
                  <div className="mb-3 text-3xl">{stat.icon}</div>
                  <div className="mb-2 bg-linear-to-r from-sky-600 to-sky-900 bg-clip-text font-display text-4xl font-bold leading-none text-transparent">
                    <AnimatedNumber active={impactVisible} suffix={stat.suffix} target={stat.target} />
                  </div>
                  <p className="text-xs font-medium leading-5 text-slate-500">{stat.label}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="scroll-mt-28 px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="gallery">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Gallery" title="Life at PTI" description="Snapshots from our training sessions, graduation ceremonies, and community events." />
          {galleryLoading ? (
            <p className="mt-9 text-sm text-slate-500">Loading gallery...</p>
          ) : galleryError ? (
            <p className="mt-9 text-sm text-red-600" role="status">{galleryError}</p>
          ) : galleryItems.length === 0 ? (
            <p className="mt-9 text-sm text-slate-500">Gallery photos will be added soon.</p>
          ) : (
            <div className="mt-9 grid auto-rows-47.5 grid-cols-2 gap-3 sm:auto-rows-55 sm:gap-4 lg:grid-cols-3">
              {galleryItems.map((item, index) => (
                <GalleryCard item={item} index={index} key={`${item.title}-${index}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="scroll-mt-28 bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="donors">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Our Donors"
            title="Thank You to Our Supporters"
            description="We are grateful to the organizations and individuals who support our work and strengthen our community."
          />
          {donorsLoading ? (
            <p className="mt-10 text-center text-sm text-slate-500">Loading donors...</p>
          ) : donorsError ? (
            <p className="mt-10 text-center text-sm text-rose-700">{donorsError}</p>
          ) : donors.length === 0 ? (
            <p className="mt-10 text-center text-sm text-slate-500">Donor information will be added soon.</p>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {donors.map((donor) => (
                <article
                  key={donor.id}
                  className="overflow-hidden rounded-2xl border border-sky-100 bg-slate-50 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex h-48 items-center justify-center bg-sky-50">
                    {donor.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={donor.imageUrl}
                        alt={`${donor.organizationName || donor.name} donor`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-sky-100 text-3xl font-bold text-sky-700">
                        {(donor.organizationName || donor.name).slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="px-5 py-5">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {donor.organizationName || "Community Supporter"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{donor.name}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="scroll-mt-28 bg-sky-50 px-5 py-16 sm:px-8 sm:py-20 lg:px-12" id="contact">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Get In Touch" title="Contact Us" />
          <div className="mt-10 grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              {contactDetails.map(({ icon, title, description }) => (
                <div className="mb-5 flex gap-4" key={title}>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-xl">{icon}</div>
                  <div>
                    <h3 className="mb-1 text-sm font-bold text-slate-900">{title}</h3>
                    <p className="text-sm leading-6 text-slate-500">{description}</p>
                  </div>
                </div>
              ))}
              <div className="mt-6 flex h-48 flex-col items-center justify-center gap-3 rounded-2xl bg-linear-to-br from-sky-600 via-sky-800 to-teal-700 text-center">
                <span className="text-3xl">🗺️</span>
                <p className="text-sm text-white/75">Itahari, Sunsari — Koshi Province, Nepal</p>
                <a className="rounded-lg border border-amber-400/50 px-4 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-400/15" href="https://maps.google.com/?q=Itahari,Sunsari,Koshi+Province,Nepal" rel="noreferrer" target="_blank">
                  Open in Google Maps →
                </a>
              </div>
            </div>
            <form className="rounded-3xl border border-sky-100 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8" onSubmit={submitContact}>
              <h3 className="mb-6 font-display text-2xl font-bold text-slate-900">Send Us a Message</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-600">Your Name
                  <input required aria-required="true" className="mt-2 w-full rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:bg-white" name="name" placeholder="Full name" />
                </label>
                <label className="block text-xs font-semibold text-slate-600">Phone / Email
                  <input required aria-required="true" className="mt-2 w-full rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:bg-white" name="contact" placeholder="Phone or email" />
                </label>
              </div>
              <label className="mt-4 block text-xs font-semibold text-slate-600">Subject
                <select className="mt-2 w-full rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-sky-500" defaultValue="Program Inquiry" name="subject">
                  {["Program Inquiry", "Partnership / Collaboration", "Donation / Funding", "Media / Press", "General Question"].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="mt-4 block text-xs font-semibold text-slate-600">Your Message
                <textarea  aria-required="true" className="mt-2 w-full resize-y rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:bg-white" name="message" placeholder="How can we help you?" rows={5} />
              </label>
              <button className="mt-5 w-full rounded-xl bg-linear-to-r from-sky-600 to-sky-800 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-700/20 transition hover:-translate-y-0.5" type="submit">
                Send Message →
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer className="bg-sky-950 px-5 pb-8 pt-14 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-9 border-b border-white/10 pb-10 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
            <div>
              <a className="inline-flex items-center gap-3" href="#">
                <BrandMark />
                <span>
                  <span className="block font-display text-base font-bold">Pyramid Technical Institute</span>
                  <span className="mt-0.5 block text-[9px] uppercase tracking-[0.12em] text-sky-300">Itahari, Sunsari · Est. 2010</span>
                </span>
              </a>
              <p className="mt-4 max-w-sm text-sm leading-6 text-white/55">
                Registered NGO providing CTEVT-affiliated vocational and technical training to empower communities in Sunsari, Koshi Province , Nepal.
              </p>
              <div className="mt-5 flex gap-2">
                {["f", "in", "yt", "tw"].map((social) => (
                  <a aria-label={`Follow us on ${social}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-xs font-semibold text-white/60 transition hover:border-sky-400/40 hover:bg-sky-400/15 hover:text-sky-300" href="#" key={social}>
                    {social}
                  </a>
                ))}
              </div>
            </div>
            {[
              { title: "Programs", links: ["Computer Hardware & Networking", "Community Health Worker", "Tailoring & Dress Making", "Digital Literacy", "Plumbing & Sanitation", "View All Programs →"], href: "#trainings" },
              { title: "Organization", links: ["About PTI", "Our Partners", "Our Impact", "Gallery", "Contact", "Annual Reports"], hrefs: ["#about", "#supporters", "#impact", "#gallery", "#contact", "#"] },
              { title: "Quick Links", links: ["Apply Now", "Verify Certificate", "Scholarship Info", "Alumni Network", "Donate", "Volunteer"], hrefs: ["/training-application", "#", "#", "#", "#", "#"] },
            ].map((column) => (
              <div key={column.title}>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-widest">{column.title}</h3>
                <ul className="space-y-2.5">
                  {column.links.map((link, index) => (
                    <li key={link}>
                      <a className="text-sm text-white/55 transition hover:text-sky-300" href={column.hrefs?.[index] ?? column.href ?? "#"}>
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-col justify-between gap-3 pt-6 text-xs text-white/40 sm:flex-row">
            <p>© 2026 Pyramid Technical Institute, Itahari, Sunsari. All rights reserved.</p>
            <p>Reg. No: 107615/069/070 · <a className="text-sky-300 hover:text-sky-200" href="#">Privacy Policy</a> · <a className="text-sky-300 hover:text-sky-200" href="#">Terms of Use</a></p>
          </div>
        </div>
      </footer>

      <div
        aria-live="polite"
        className={`fixed bottom-6 right-6 z-60 min-w-60 rounded-xl border border-sky-100 bg-white px-5 py-4 text-sm font-medium text-slate-800 shadow-xl transition duration-300 ${toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-20 opacity-0"}`}
        role="status"
      >
        {toast}
      </div>
    </main>
  );
}
