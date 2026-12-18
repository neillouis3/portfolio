"use client";

import { ThemeSwitcher } from "./themeSwitch";
import { Breadcrumbs, BreadcrumbItem } from "@heroui/react";
import React from "react";

interface NavBarProps {
  currentPage: string;
  onBreadcrumbClick: (key: string | number) => void;
}

export default function NavBar({ currentPage, onBreadcrumbClick }: NavBarProps) {
  return (
    <div
      data-intro-nav
      className="bg-white/70 dark:bg-darkback_ground/70 backdrop-blur-sm w-full h-fit top-0 z-50 fixed justify-center items-center flex pb-4 pt-8 "
    >
      <div
        data-intro-unit="nav"
        data-intro-measure
        className="w-[60%] flex flex-row justify-between items-center"
      >
        <Breadcrumbs
          size="md"
          onAction={(key) => onBreadcrumbClick(key as string | number)}
          classNames={{
            list: "gap-2",
          }}
          itemClasses={{
            item: [
              "px-2 py-0.5",
              "data-[current=true]:text-foreground transition-colors",
            ],
          }}
        >
          <BreadcrumbItem
            key="about"
            isCurrent={currentPage === "about"}
            onClick={() => onBreadcrumbClick("about")}
          >
            About
          </BreadcrumbItem>
          <BreadcrumbItem
            key="work"
            isCurrent={currentPage === "work"}
            onClick={() => onBreadcrumbClick("work")}
          >
            Experience
          </BreadcrumbItem>
          <BreadcrumbItem
            key="education"
            isCurrent={currentPage === "education"}
            onClick={() => onBreadcrumbClick("education")}
          >
            Education
          </BreadcrumbItem>
          <BreadcrumbItem
            key="projects"
            isCurrent={currentPage === "projects"}
            onClick={() => onBreadcrumbClick("projects")}
          >
            Projects
          </BreadcrumbItem>
        </Breadcrumbs>

        <div data-intro-theme className="w-8 h-8 shrink-0 flex items-center justify-center">
          <ThemeSwitcher />
        </div>
      </div>
    </div>
  );
}
