export const receipts = {
  title: "Resibo",
  empty: {
    none: "Dito lalabas ang mga litrato ng resibo, una ang pinakabago.",
    action: "Magdagdag ng resibo",
    noMatch: 'Walang resibong tugma sa "{{search}}".',
  },
  capture: {
    title: "Magdagdag ng resibo",
    take: "Kumuha ng litrato",
    choose: "Pumili ng litrato",
    file: "Pumili ng file",
    drop: "I-drop dito ang litrato o PDF",
  },
  review: { title: "Tingnan ang litrato", photo: "Ang litrato mo ng resibo", pdf: "PDF, {{size}} KB" },
} as const;
