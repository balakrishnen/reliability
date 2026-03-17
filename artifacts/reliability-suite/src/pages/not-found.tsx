import { Layout } from "@/components/layout";
import { Link } from "wouter";
import { ShieldAlert } from "lucide-react";

export default function NotFound() {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-[70vh] text-center">
        <ShieldAlert className="w-24 h-24 text-muted-foreground/30 mb-6" />
        <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">404</h1>
        <p className="text-muted-foreground mb-8">The page you are looking for does not exist or has been moved.</p>
        <Link href="/" className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors">
          Return to Dashboard
        </Link>
      </div>
    </Layout>
  );
}
