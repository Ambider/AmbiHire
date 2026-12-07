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
    <footer className="bg-ambi-navy text-white/75">
      <div className="mx-auto grid max-w-site gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            AmbiHire connects candidates, recruiters and platform admins in one
            intelligent recruitment ecosystem.
          </p>
          <div className="mt-6 flex gap-3">
            {[
              ["work", "Professional network"],
              ["alternate_email", "Social profile"],
              ["public", "Website"],
            ].map(([icon, label]) => (
              <span
                key={icon}
                title={`${label} (coming soon)`}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20"
              >
                <MaterialIcon name={icon} className="text-[20px]" />
              </span>
            ))}
          </div>
        </div>
        {COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h3 className="font-display text-sm font-bold text-white">
              {title}
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {links.map(([label, to]) => (
                <li key={label}>
                  {!to && (
                    <span title="Coming soon" className="cursor-default">
                      {label}
                    </span>
                  )}
                  {to?.startsWith("#") && (
                    <Link className="hover:text-white" to={`/${to}`}>
                      {label}
                    </Link>
                  )}{" "}
                  {to?.startsWith("/") && (
                    <Link className="hover:text-white" to={to}>
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-6 text-center text-sm">
        &copy; 2026 AmbiHire. All rights reserved.
      </div>
    </footer>
  );
}
