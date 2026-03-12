import { useState } from "react";
import { useGetNews } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/Badge";
import { Globe, ExternalLink, Newspaper } from "lucide-react";
import { format } from "date-fns";

// Reusing standard react-simple-maps imports (simulated for compilation if types missing, but valid at runtime)
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";

const geoUrl = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

export default function News() {
  const [selectedCountry, setSelectedCountry] = useState<string>("US");
  const { data: news, isLoading } = useGetNews({ country: selectedCountry });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Global News Intelligence</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">NLP-driven sentiment analysis by region</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-160px)] min-h-[600px]">
        <div className="lg:col-span-8 glass-panel rounded-2xl overflow-hidden relative">
          <div className="absolute top-4 left-4 z-10">
            <Badge variant="outline" className="bg-background/80 backdrop-blur-md">
              <Globe className="w-3 h-3 mr-2 inline" /> Interactive Map
            </Badge>
          </div>
          
          <div className="w-full h-full bg-[#030712]">
            <ComposableMap projectionConfig={{ scale: 140 }}>
              <ZoomableGroup>
                <Geographies geography={geoUrl}>
                  {({ geographies }) =>
                    geographies.map((geo) => {
                      const isSelected = selectedCountry === geo.id;
                      return (
                        <Geography
                          key={geo.rsmKey}
                          geography={geo}
                          onClick={() => setSelectedCountry(geo.id)}
                          style={{
                            default: {
                              fill: isSelected ? "#00e5ff" : "#1e293b",
                              outline: "none",
                              stroke: "#0f172a",
                              strokeWidth: 0.5
                            },
                            hover: {
                              fill: "#818cf8",
                              outline: "none",
                              cursor: "pointer"
                            },
                            pressed: {
                              fill: "#00e5ff",
                              outline: "none"
                            }
                          }}
                        />
                      );
                    })
                  }
                </Geographies>
              </ZoomableGroup>
            </ComposableMap>
          </div>
        </div>

        <div className="lg:col-span-4 glass-panel rounded-2xl flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-border bg-muted/20">
            <h2 className="text-lg font-medium uppercase tracking-wider flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-primary" /> Intelligence Feed
            </h2>
            <p className="text-xs text-muted-foreground font-mono mt-1">Region code: {selectedCountry}</p>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {isLoading ? (
              <div className="flex justify-center p-8 text-primary animate-pulse font-mono">Parsing sources...</div>
            ) : !news || news.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground font-mono">No relevant financial data for this region.</div>
            ) : (
              news.map((article) => (
                <a 
                  key={article.id} 
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 rounded-xl border border-border/50 hover:border-primary/50 hover:bg-primary/5 transition-all group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant={article.sentiment === 'positive' ? 'success' : article.sentiment === 'negative' ? 'destructive' : 'outline'}>
                      {article.sentiment}
                    </Badge>
                    <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <h3 className="font-medium text-foreground mb-2 line-clamp-2 leading-snug">{article.title}</h3>
                  <div className="flex justify-between items-center text-xs font-mono text-muted-foreground">
                    <span>{article.source}</span>
                    <span>{format(new Date(article.publishedAt), 'MMM dd, HH:mm')}</span>
                  </div>
                </a>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
