'use client'

import { Box, Button } from "@mui/material";
import { usePathname, useRouter } from "next/navigation";

const tabs = [
  { label: "Inventory", path: "/inventory" },
  { label: "Purchase", path: "/purchase" },
];

export default function AppNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <Box
      display="flex"
      gap={1}
      padding={1.5}
      sx={{
        position: "absolute",
        top: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2,
        bgcolor: "rgba(255, 255, 255, 0.92)",
        borderRadius: "8px",
        boxShadow: "0px 4px 6px rgba(0, 0, 0, 0.1)",
      }}
    >
      {tabs.map(({ label, path }) => {
        const active = pathname === path;
        return (
          <Button
            key={path}
            variant={active ? "contained" : "outlined"}
            onClick={() => router.push(path)}
            sx={{
              bgcolor: active ? "#0c3769" : "transparent",
              color: active ? "#fff" : "#0c3769",
              borderColor: "#0c3769",
              fontWeight: "bold",
              "&:hover": {
                bgcolor: active ? "#63a2eb" : "rgba(12, 55, 105, 0.08)",
                borderColor: "#0c3769",
              },
            }}
          >
            {label}
          </Button>
        );
      })}
    </Box>
  );
}
