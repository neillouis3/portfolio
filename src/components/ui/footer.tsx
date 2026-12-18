import { Snippet } from "@heroui/snippet";
import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  InstagramIcon,
  Linkedin01Icon,
  Github01Icon,
} from "@hugeicons/core-free-icons";

const iconClass =
  "transition-colors text-foreground dark:text-darkforeground hover:opacity-70";

export default function Footer() {
  return (
    <div
      data-intro-footer
      className="bg-white/70 dark:bg-darkback_ground/70 backdrop-blur-sm w-full h-fit bottom-0 z-14 fixed justify-center items-center flex pb-12 pt-4 max-lg:hidden"
    >
      <div
        data-intro-unit="footer"
        data-intro-measure
        className="w-[60%] flex flex-row justify-start items-center"
      >
        <div
          data-intro-footer-chrome
          className="flex flex-row items-center justify-center gap-4"
        >
          <div data-intro-footer-snippet className="max-md:hidden">
            <Snippet symbol="@" size="md">
              neil03.castillon@gmail.com
            </Snippet>
          </div>
          <div data-intro-footer-social className="flex flex-row items-center gap-4">
            <a
              href="https://www.instagram.com/neillouis3"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              data-intro-footer-icon
              className={iconClass}
            >
              <HugeiconsIcon icon={InstagramIcon} size={24} strokeWidth={1.5} />
            </a>
            <a
              href="https://www.linkedin.com/in/neillouis3"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              data-intro-footer-icon
              className={iconClass}
            >
              <HugeiconsIcon icon={Linkedin01Icon} size={24} strokeWidth={1.5} />
            </a>
            <a
              href="https://www.github.com/neillouis3"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              data-intro-footer-icon
              className={iconClass}
            >
              <HugeiconsIcon icon={Github01Icon} size={24} strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
