"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import { CART_ADDED_EVENT } from "@/lib/cartAdded";

/**
 * Popup at the bottom of the screen after adding from a product card:
 * "… е додаден во кошничката" + a "Види кошничка" button, so customers
 * know it worked and where the cart is. Closes by itself after 5 s.
 */
export default function CartAddedToast() {
  // `key` restarts the timer when another product is added while it's open.
  // The text stays after closing, so the popup can fade out with it.
  const [notice, setNotice] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onAdded = (e) => {
      const { name, qty } = e.detail ?? {};
      setNotice({
        key: Date.now(),
        text:
          qty > 1
            ? `Додадени ${qty} × „${name}“ во кошничката.`
            : `„${name}“ е додаден во кошничката.`,
      });
      setOpen(true);
    };
    window.addEventListener(CART_ADDED_EVENT, onAdded);
    return () => window.removeEventListener(CART_ADDED_EVENT, onAdded);
  }, []);

  const close = () => setOpen(false);

  return (
    <Snackbar
      key={notice?.key}
      open={open}
      autoHideDuration={5000}
      onClose={(_, reason) => {
        if (reason !== "clickaway") close();
      }}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      // On phones keep clear of the round contact button in the bottom-right corner
      sx={{ right: { xs: 84, sm: "auto" }, bottom: { xs: 16, sm: 24 } }}
    >
      <Alert
        severity="success"
        variant="filled"
        sx={{
          width: "100%",
          alignItems: "center",
          fontWeight: 600,
          boxShadow: "0 12px 30px -10px rgba(0,0,0,0.35)",
          "& .MuiAlert-message": { overflow: "hidden" },
          "& .MuiAlert-action": { pt: 0 },
        }}
        action={
          <Button
            component={Link}
            href="/kosnicka"
            onClick={close}
            size="small"
            variant="contained"
            startIcon={<ShoppingCartIcon />}
            sx={{
              bgcolor: "common.white",
              color: "success.dark",
              textTransform: "none",
              fontWeight: 700,
              whiteSpace: "nowrap",
              boxShadow: "none",
              "&:hover": { bgcolor: "grey.100", boxShadow: "none" },
            }}
          >
            Види кошничка
          </Button>
        }
      >
        {notice?.text}
      </Alert>
    </Snackbar>
  );
}
