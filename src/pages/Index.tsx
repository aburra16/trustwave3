import { useSeoMeta } from '@unhead/react';
import { Link } from 'react-router-dom';
import { Search, Music2, Users, Zap, ArrowRight } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { APP_NAME, APP_DESCRIPTION, APP_TAGLINE } from '@/lib/constants';

const Index = () => {
  useSeoMeta({
    title: APP_NAME,
    description: APP_DESCRIPTION,
  });

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-tw-purple/10 border border-tw-purple/20 text-tw-purple text-sm mb-6">
            <Zap className="w-4 h-4" />
            Powered by Web-of-Trust
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="bg-gradient-to-r from-tw-purple via-tw-cyan to-tw-purple bg-clip-text text-transparent">
              {APP_NAME}
            </span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8">
            {APP_TAGLINE}. No algorithms, no gatekeepers — just music curated by people you trust.
          </p>
          
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button asChild size="lg" className="bg-gradient-to-r from-tw-purple to-tw-cyan hover:opacity-90">
              <Link to="/search">
                <Search className="w-5 h-5 mr-2" />
                Search Music
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/musicians">
                <Users className="w-5 h-5 mr-2" />
                Browse Artists
              </Link>
            </Button>
          </div>
        </div>
        
        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-16">
          <div className="p-6 rounded-2xl bg-card border border-border/50 hover:border-tw-purple/30 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-tw-purple/10 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-tw-purple" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Web-of-Trust Curation</h3>
            <p className="text-sm text-muted-foreground">
              Discover music through your trusted network. Every recommendation comes from real people, not algorithms.
            </p>
          </div>
          
          <div className="p-6 rounded-2xl bg-card border border-border/50 hover:border-tw-cyan/30 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-tw-cyan/10 flex items-center justify-center mb-4">
              <Music2 className="w-6 h-6 text-tw-cyan" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Decentralized Catalog</h3>
            <p className="text-sm text-muted-foreground">
              All music data lives on Nostr. No central server, no censorship — the catalog belongs to everyone.
            </p>
          </div>
          
          <div className="p-6 rounded-2xl bg-card border border-border/50 hover:border-tw-success/30 transition-colors">
            <div className="w-12 h-12 rounded-xl bg-tw-success/10 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6 text-tw-success" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Value-for-Value</h3>
            <p className="text-sm text-muted-foreground">
              Support artists directly with Lightning payments. Stream music and send sats in real-time.
            </p>
          </div>
        </div>
        
        {/* CTA Section */}
        <div className="text-center max-w-2xl mx-auto py-12 px-6 rounded-2xl bg-gradient-to-br from-tw-purple/10 to-tw-cyan/10 border border-tw-purple/20">
          <h2 className="text-2xl font-bold mb-4">Ready to discover new music?</h2>
          <p className="text-muted-foreground mb-6">
            Search the catalog, import your favorite artists, and start building your trusted music network.
          </p>
          <Button asChild size="lg" className="bg-gradient-to-r from-tw-purple to-tw-cyan hover:opacity-90">
            <Link to="/search">
              Get Started
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>
      </div>
    </MainLayout>
  );
};

export default Index;
