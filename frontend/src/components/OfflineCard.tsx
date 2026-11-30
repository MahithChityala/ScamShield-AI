import { Button, Card, CardContent, List, ListItem, ListItemIcon, ListItemText, Typography } from "@mui/material";
import { CheckCircle2, Volume2 } from "lucide-react";

const UNIVERSAL_RULES = [
  "Hang up the phone right away if anyone pressures you.",
  "Send no money or OTP, PIN, or bank details to anyone.",
  "Call 1930 (National Cybercrime Helpline) or ask a trusted family member.",
];

export function OfflineCard() {
  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(UNIVERSAL_RULES.join(" "));
    window.speechSynthesis.speak(utterance);
  };

  return (
    <Card
      component="section"
      aria-label="Offline Safety Rules"
      variant="outlined"
      sx={{ borderColor: "warning.main", bgcolor: "#fffbeb", width: "100%", textAlign: "left" }}
    >
      <CardContent>
        <Typography variant="h3" gutterBottom>
          Three Universal Safety Rules
        </Typography>
        <List dense>
          {UNIVERSAL_RULES.map((rule) => (
            <ListItem key={rule} disableGutters>
              <ListItemIcon sx={{ minWidth: 36, color: "warning.main" }}>
                <CheckCircle2 size={22} aria-hidden="true" />
              </ListItemIcon>
              <ListItemText primary={rule} />
            </ListItem>
          ))}
        </List>
        <Button
          variant="contained"
          startIcon={<Volume2 size={22} aria-hidden="true" />}
          onClick={handleReadAloud}
          sx={{ mt: 1 }}
        >
          Read Aloud
        </Button>
      </CardContent>
    </Card>
  );
}
