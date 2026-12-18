import { createFileRoute } from "@tanstack/react-router";
import { NavigationBar } from "@/components/navigation";
import { HeroSection } from "@/demo/landing/hero-section";
import { FeaturesSection } from "@/demo/landing/features-section";
import { ClaudeCodeSection } from "@/demo/landing/claude-code-section";
import { CoursePromoSection } from "@/demo/landing/course-promo-section";
import { Footer } from "@/demo/landing/footer";
import { MiddlewareDemo } from "@/demo";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavigationBar />
      <main>
        <HeroSection />
        <ClaudeCodeSection />
        <FeaturesSection />
        <MiddlewareDemo />
        <CoursePromoSection />
      </main>
      <Footer />
    </div>
  );
}
