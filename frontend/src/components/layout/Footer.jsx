import { Link } from "react-router-dom";
import Logo from "../common/Logo.jsx";
import MaterialIcon from "../common/MaterialIcon.jsx";

const COLUMNS = [
  {
    title: "Platform",
    links: [
      ["Home", "#home"],
      ["About", "#about"],
      ["Features", "#features"],
      ["How It Works", "#how-it-works"],
    ],
  },
  {
    title: "For Users",
    links: [
      ["Candidates", "#candidates"],
      ["Recruiters", "#recruiters"],
      ["Login", "/login"],
      ["Sign Up", "/register"],
    ],
  },
  {
    title: "Support",
    links: [
      ["Contact Us"],
      ["Help Center"],
      ["Privacy Policy"],
      ["Terms and Conditions"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#0B1B2B] text-white/65">
      <div className="mx-auto grid max-w-site gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:px-8 lg:py-16">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
            AmbiHire connects candidates, recruiters and platform admins in one
            intelligent recruitment ecosystem.
          </p>
          <div className="mt-6 flex gap-2.5">
            {[
              ["work", "Professional network"],
              ["alternate_email", "Social profile"],
              ["public", "Website"],
            ].map(([icon, label]) => (
              <span
                key={icon}
                title={`${label} (coming soon)`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-white/70"
              >
                <MaterialIcon name={icon} className="text-[18px]" />
              </span>
            ))}
          </div>
        </div>
        {COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
              {title}
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {links.map(([label, to]) => (
                <li key={label}>
                  {!to && (
                    <span title="Coming soon" className="cursor-default text-white/45">
                      {label}
                    </span>
                  )}
                  {to?.startsWith("#") && (
                    <Link className="text-white/70 transition-colors hover:text-white" to={`/${to}`}>
                      {label}
                    </Link>
                  )}
                  {to?.startsWith("/") && (
                    <Link className="text-white/70 transition-colors hover:text-white" to={to}>
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-site flex-col items-center justify-between gap-2 px-4 py-6 text-[13px] text-white/45 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; 2026 AmbiHire. All rights reserved.</p>
          <p>Intelligent hiring. Human decisions.</p>
        </div>
      </div>
    </footer>
  );
}
