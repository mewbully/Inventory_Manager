'use client'

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
} from "firebase/firestore";
import { firestore } from "../../firebase";
import AppNav from "../components/AppNav";

const UNIT_OPTIONS = ["piece", "packet", "carton"];
const PAYMENT_OPTIONS = ["Paid", "Credit"];

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#fff",
    "& fieldset": {
      borderColor: "#062952",
      borderWidth: "2px",
    },
    "&:hover fieldset": {
      borderColor: "#3a5a8a",
    },
    "&.Mui-focused fieldset": {
      borderColor: "#3a5a8a",
    },
  },
};

const emptyForm = () => ({
  date: new Date().toISOString().slice(0, 10),
  supplier: "",
  itemDescription: "",
  unit: "piece",
  quantity: "",
  unitCost: "",
  paymentStatus: "Paid",
});

const formatMoney = (value) => {
  const amount = Number(value);
  if (Number.isNaN(amount)) return "0.00";
  return amount.toFixed(2);
};

export default function PurchasePage() {
  const [purchases, setPurchases] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const total = useMemo(() => {
    const quantity = Number(form.quantity);
    const unitCost = Number(form.unitCost);
    if (!form.quantity || !form.unitCost || Number.isNaN(quantity) || Number.isNaN(unitCost)) {
      return 0;
    }
    return quantity * unitCost;
  }, [form.quantity, form.unitCost]);

  const updatePurchases = async () => {
    const snapshot = query(collection(firestore, "purchases"));
    const docs = await getDocs(snapshot);
    const purchaseList = [];
    docs.forEach((purchaseDoc) => {
      purchaseList.push({
        id: purchaseDoc.id,
        ...purchaseDoc.data(),
      });
    });
    purchaseList.sort((a, b) => {
      const dateCompare = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCompare !== 0) return dateCompare;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    setPurchases(purchaseList);
  };

  const increaseInventoryQuantity = async (itemDescription, quantity) => {
    const trimmedName = itemDescription.trim();
    const snapshot = await getDocs(query(collection(firestore, "inventory")));
    let existingName = null;

    snapshot.forEach((inventoryDoc) => {
      if (inventoryDoc.id.toLowerCase() === trimmedName.toLowerCase()) {
        existingName = inventoryDoc.id;
      }
    });

    const itemName = existingName || trimmedName;
    const docRef = doc(collection(firestore, "inventory"), itemName);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const currentQuantity = Number(docSnap.data().quantity) || 0;
      await setDoc(docRef, { quantity: currentQuantity + quantity });
    } else {
      await setDoc(docRef, { quantity });
    }
  };

  const handleChange = (field) => (event) => {
    setForm((current) => ({
      ...current,
      [field]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const quantity = Number(form.quantity);
    const unitCost = Number(form.unitCost);

    if (!form.date || !form.supplier.trim() || !form.itemDescription.trim() || !form.unit.trim()) {
      setError("Please fill in date, supplier, item description, and unit.");
      return;
    }
    if (!form.quantity || Number.isNaN(quantity) || quantity <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }
    if (form.unitCost === "" || Number.isNaN(unitCost) || unitCost < 0) {
      setError("Unit cost must be zero or greater.");
      return;
    }

    setSaving(true);
    try {
      const purchase = {
        date: form.date,
        supplier: form.supplier.trim(),
        itemDescription: form.itemDescription.trim(),
        unit: form.unit.trim(),
        quantity,
        unitCost,
        total: quantity * unitCost,
        paymentStatus: form.paymentStatus,
        createdAt: Date.now(),
      };

      await addDoc(collection(firestore, "purchases"), purchase);
      try {
        await increaseInventoryQuantity(purchase.itemDescription, purchase.quantity);
        setSuccess("Purchase recorded and inventory quantity updated.");
      } catch (inventoryError) {
        setError(
          inventoryError.message ||
            "Purchase saved, but inventory quantity could not be updated."
        );
      }
      await updatePurchases();
      setForm(emptyForm());
    } catch (submitError) {
      const message = submitError.message || "Could not save the purchase.";
      setError(
        message.includes("permissions")
          ? "Please log in to view and record purchases."
          : message
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    updatePurchases().catch((loadError) => {
      const message = loadError.message || "Could not load purchases.";
      setError(
        message.includes("permissions")
          ? "Please log in to view and record purchases."
          : message
      );
    });
  }, []);

  return (
    <Box
      width="100vw"
      minHeight="100vh"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap={2}
      paddingTop="88px"
      paddingBottom={4}
      sx={{
        backgroundImage: "url('/image2_copy.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <AppNav />

      <Box border="1px solid #333" width="960px" maxWidth="94vw">
        <Box
          width="100%"
          minHeight="100px"
          display="flex"
          bgcolor="#dc7af5"
          alignItems="center"
          justifyContent="center"
        >
          <Typography
            variant="h2"
            color="#080808"
            sx={{
              fontFamily: "Indie Flower, cursive",
            }}
          >
            Purchases
          </Typography>
        </Box>

        <Box
          padding={3}
          sx={{
            background: "linear-gradient(135deg, #d44ef5 0%, #7dbbfa 100%)",
          }}
        >
          <Typography
            variant="h6"
            color="#fff"
            sx={{ fontWeight: "bold", mb: 2 }}
          >
            Record a Purchase
          </Typography>
          <Typography variant="body2" color="#fff" sx={{ mb: 2 }}>
            Saving a purchase adds the quantity to inventory. A new item is created if it is not already listed.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit}
            display="grid"
            gridTemplateColumns={{ xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr 1fr" }}
            gap={2}
            paddingTop={1}
          >
            <TextField
              label="Date"
              type="date"
              value={form.date}
              onChange={handleChange("date")}
              InputLabelProps={{ shrink: true }}
              sx={fieldSx}
              required
            />
            <TextField
              label="Supplier"
              value={form.supplier}
              onChange={handleChange("supplier")}
              sx={fieldSx}
              required
            />
            <TextField
              label="Item Description"
              value={form.itemDescription}
              onChange={handleChange("itemDescription")}
              sx={fieldSx}
              required
            />
            <Autocomplete
              freeSolo
              options={UNIT_OPTIONS}
              value={form.unit}
              onChange={(_, value) => {
                setForm((current) => ({
                  ...current,
                  unit: value || "",
                }));
              }}
              onInputChange={(_, value) => {
                setForm((current) => ({
                  ...current,
                  unit: value,
                }));
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Unit"
                  sx={fieldSx}
                  required
                />
              )}
            />
            <TextField
              label="Quantity"
              type="number"
              inputProps={{ min: 0, step: "any" }}
              value={form.quantity}
              onChange={handleChange("quantity")}
              sx={fieldSx}
              required
            />
            <TextField
              label="Unit Cost"
              type="number"
              inputProps={{ min: 0, step: "0.01" }}
              value={form.unitCost}
              onChange={handleChange("unitCost")}
              sx={fieldSx}
              required
            />
            <TextField
              label="Total"
              value={formatMoney(total)}
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              sx={fieldSx}
            />
            <FormControl sx={fieldSx}>
              <InputLabel id="payment-label">Paid or Credit</InputLabel>
              <Select
                labelId="payment-label"
                label="Paid or Credit"
                value={form.paymentStatus}
                onChange={handleChange("paymentStatus")}
              >
                {PAYMENT_OPTIONS.map((status) => (
                  <MenuItem key={status} value={status}>
                    {status}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Box gridColumn={{ xs: "1", sm: "1 / -1" }} display="flex" justifyContent="flex-end">
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                sx={{
                  bgcolor: "#0c3769",
                  color: "#fff",
                  "&:hover": {
                    bgcolor: "#63a2eb",
                  },
                }}
              >
                {saving ? "Saving..." : "Add Purchase"}
              </Button>
            </Box>
          </Box>
        </Box>

        <TableContainer
          sx={{
            maxHeight: 420,
            background: "linear-gradient(90deg, #a4c2fc 0%, #ead8ed 100%)",
          }}
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                {["Date", "Supplier", "Item Description", "Unit", "Quantity", "Unit Cost", "Total", "Paid or Credit"].map(
                  (heading) => (
                    <TableCell
                      key={heading}
                      sx={{
                        fontWeight: "bold",
                        bgcolor: "#f0f0f0",
                        color: "#333",
                      }}
                    >
                      {heading}
                    </TableCell>
                  )
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {purchases.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="#333">No purchases recorded yet.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                purchases.map((purchase) => (
                  <TableRow key={purchase.id}>
                    <TableCell>{purchase.date}</TableCell>
                    <TableCell>{purchase.supplier}</TableCell>
                    <TableCell>{purchase.itemDescription}</TableCell>
                    <TableCell>{purchase.unit}</TableCell>
                    <TableCell>{purchase.quantity}</TableCell>
                    <TableCell>{formatMoney(purchase.unitCost)}</TableCell>
                    <TableCell>{formatMoney(purchase.total)}</TableCell>
                    <TableCell>{purchase.paymentStatus}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
