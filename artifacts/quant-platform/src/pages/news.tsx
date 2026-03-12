import { useState } from "react";
import { useGetNews } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/Badge";
import { Globe, ExternalLink, Newspaper, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { format } from "date-fns";

import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";

const geoUrl = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// ISO 3166-1 numeric → alpha-2 mapping (key countries)
const NUMERIC_TO_ALPHA2: Record<string, string> = {
  "840": "US", "826": "GB", "276": "DE", "392": "JP", "156": "CN",
  "356": "IN", "250": "FR", "036": "AU", "124": "CA", "076": "BR",
  "410": "KR", "702": "SG", "344": "HK", "756": "CH", "710": "ZA",
  "380": "IT", "724": "ES", "528": "NL", "056": "BE",
  "752": "SE", "578": "NO", "208": "DK", "246": "FI", "040": "AT",
  "620": "PT", "616": "PL", "203": "CZ", "348": "HU", "300": "GR",
  "792": "TR", "643": "RU", "484": "MX", "032": "AR", "152": "CL",
  "170": "CO", "604": "PE", "458": "MY", "764": "TH", "360": "ID",
  "608": "PH", "704": "VN", "566": "NG", "818": "EG", "504": "MA",
  "682": "SA", "784": "AE", "376": "IL", "586": "PK", "050": "BD",
};

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", GB: "United Kingdom", DE: "Germany", JP: "Japan",
  CN: "China", IN: "India", FR: "France", AU: "Australia", CA: "Canada",
  BR: "Brazil", KR: "South Korea", SG: "Singapore", HK: "Hong Kong",
  CH: "Switzerland", ZA: "South Africa", IT: "Italy", ES: "Spain",
  RU: "Russia", MX: "Mexico", AR: "Argentina",
};

function numericToAlpha2(numericId: string): string | null {
  const padded = numericId.padStart(3, "0");
  return NUMERIC_TO_ALPHA2[padded] ?? NUMERIC_TO_ALPHA2[numericId] ?? null;
}

function SentimentIcon({ sentiment }: { sentiment: string }) {
  if (sentiment === "positive") return <TrendingUp className="w-3 h-3" />;
  if (sentiment === "negative") return <TrendingDown className="w-3 h-3" />;
  return <Minus className="w-3 h-3" />;
}

export default function News() {
  const [selectedCountry, setSelectedCountry] = useState<string>("US");
  const { data: news, isLoading } = useGetNews({ country: selectedCountry });

  const countryName = COUNTRY_NAMES[selectedCountry] ?? selectedCountry;

  const sentimentSummary = news?.reduce(
    (acc, n) => {
      acc[n.sentiment as "positive" | "negative" | "neutral"] = (acc[n.sentiment as keyof typeof acc] ?? 0) + 1;
      return acc;
    },
    { positive: 0, negative: 0, neutral: 0 }
  ) ?? { positive: 0, negative: 0, neutral: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Global News Intelligence</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">NLP-driven sentiment analysis powered by X / Twitter</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" style={{ minHeight: "calc(100vh - 200px)" }}>
        <div className="lg:col-span-8 glass-panel rounded-2xl overflow-hidden relative" style={{ minHeight: 480 }}>
          <div className="absolute top-4 left-4 z-10">
            <Badge variant="outline" className="bg-background/80 backdrop-blur-md">
              <Globe className="w-3 h-3 mr-2 inline" /> Click a country to load news
            </Badge>
          </div>
          <div className="absolute top-4 right-4 z-10 bg-background/80 backdrop-blur-md rounded-lg border border-border/50 px-3 py-1.5 text-xs font-mono">
            <span className="text-primary font-semibold">{countryName}</span>
            <span className="text-muted-foreground ml-2">({selectedCountry})</span>
          </div>

          <div className="w-full h-full bg-[#030712] flex items-center justify-center" style={{ minHeight: 480 }}>
            <ComposableMap projectionConfig={{ scale: 140 }} style={{ width: "100%", height: "100%", minHeight: 480 }}>
              <ZoomableGroup>
                <Geographies geography={geoUrl}>
                  {({ geographies }) =>
                    geographies.map((geo) => {
                      const alpha2 = numericToAlpha2(String(geo.id));
                      const isSelected = alpha2 === selectedCountry;
                      const isKnown = alpha2 !== null;
                      return (
                        <Geography
                          key={geo.rsmKey}
                          geography={geo}
                          onClick={() => {
                            if (alpha2) setSelectedCountry(alpha2);
                          }}
                          style={{
                            default: {
                              fill: isSelected ? "#00e5ff" : isKnown ? "#1e3a5f" : "#0f172a",
                              outline: "none",
                              stroke: "#0f172a",
                              strokeWidth: 0.5,
                              cursor: isKnown ? "pointer" : "default",
                            },
                            hover: {
                              fill: isKnown ? "#818cf8" : "#0f172a",
                              outline: "none",
                              cursor: isKnown ? "pointer" : "default",
                            },
                            pressed: {
                              fill: "#00e5ff",
                              outline: "none",
                            },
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

        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Sentiment Summary */}
          {news && news.length > 0 && (
            <div className="glass-panel rounded-2xl p-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">Sentiment Breakdown</h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-2">
                  <div className="text-green-400 font-bold text-xl">{sentimentSummary.positive}</div>
                  <div className="text-xs text-green-400/70 font-mono">Bullish</div>
                </div>
                <div className="bg-slate-500/10 border border-slate-500/20 rounded-lg p-2">
                  <div className="text-slate-400 font-bold text-xl">{sentimentSummary.neutral}</div>
                  <div className="text-xs text-slate-400/70 font-mono">Neutral</div>
                </div>
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                  <div className="text-red-400 font-bold text-xl">{sentimentSummary.negative}</div>
                  <div className="text-xs text-red-400/70 font-mono">Bearish</div>
                </div>
              </div>
            </div>
          )}

          {/* News Feed */}
          <div className="glass-panel rounded-2xl flex flex-col flex-1 overflow-hidden" style={{ minHeight: 360 }}>
            <div className="p-4 border-b border-border bg-muted/20 flex-shrink-0">
              <h2 className="text-sm font-medium uppercase tracking-wider flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-primary" /> Intelligence Feed
              </h2>
              <p className="text-xs text-muted-foreground font-mono mt-0.5">{countryName} · {news?.length ?? 0} articles</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {isLoading ? (
                <div className="flex flex-col items-center gap-3 p-8 text-primary font-mono">
                  <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  <span className="text-sm">Parsing sources...</span>
                </div>
              ) : !news || news.length === 0 ? (
                <div className="text-center p-8 text-muted-foreground font-mono text-sm">
                  No financial intelligence available for this region.
                </div>
              ) : (
                news.map((article) => (
                  <a
                    key={article.id}
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 rounded-xl border border-border/40 hover:border-primary/50 hover:bg-primary/5 transition-all group"
                  >
                    <div className="flex justify-between items-start mb-1.5">
                      <Badge
                        variant={article.sentiment === "positive" ? "success" : article.sentiment === "negative" ? "destructive" : "outline"}
                        className="flex items-center gap-1 text-xs"
                      >
                        <SentimentIcon sentiment={article.sentiment} />
                        {article.sentiment}
                      </Badge>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                    </div>
                    <h3 className="font-medium text-foreground text-sm mb-1.5 line-clamp-2 leading-snug">{article.title}</h3>
                    <div className="flex justify-between items-center text-xs font-mono text-muted-foreground">
                      <span className="text-primary/70">{article.source}</span>
                      <span>{format(new Date(article.publishedAt), "MMM dd, HH:mm")}</span>
                    </div>
                    {typeof article.sentimentScore === "number" && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1 bg-muted/30 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${article.sentiment === "positive" ? "bg-green-500" : article.sentiment === "negative" ? "bg-red-500" : "bg-slate-500"}`}
                            style={{ width: `${Math.abs(article.sentimentScore) * 100}%`, marginLeft: article.sentiment === "negative" ? `${(1 - Math.abs(article.sentimentScore)) * 100}%` : undefined }}
                          />
                        </div>
                        <span className="text-xs font-mono text-muted-foreground">{(article.sentimentScore * 100).toFixed(0)}%</span>
                      </div>
                    )}
                  </a>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
