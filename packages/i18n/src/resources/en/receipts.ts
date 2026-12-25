export const receipts = {
  title: "Receipts",
  empty: {
    none: "Photos of receipts you take will show here, latest first.",
    action: "Add a receipt",
    noMatch: 'No receipts match "{{search}}".',
  },
  capture: {
    title: "Add a receipt",
    take: "Take photo",
    choose: "Choose photo",
    file: "Choose a file",
    drop: "Drop a photo or a PDF here",
  },
  review: { title: "Check the photo", photo: "Your photo of the receipt", pdf: "PDF, {{size}} KB" },
} as const;
