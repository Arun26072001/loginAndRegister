import { useEffect, useState } from "react";

function HomePage() {
  const [items, setItems] = useState([
    "Invoice created successfully",
    "Payment received from customer",
    "GST applied at 18 percent",
    "TDS deducted for service",
    "Discount applied to total amount",
    "Journal entry recorded",
    "Account balance updated",
    "Invoice sent via email",
    "Tax calculation completed",
    "Adjustment entry posted"
  ]);
  const [viewItems, setViewItems] = useState([]);
  const [searchTxt, setSearchTxt] = useState("");

  function textHighlighter(txt) {
    const searchedItems = items.filter((item) => {
      if (item.toLowerCase().includes(txt)) {
        return item
      }
    });
    const result  = searchedItems.map((item) => item.toLowerCase().replace(txt, `<span style="background-color: yellow;">${txt}</span>`))
    setViewItems(
      result
    )
  }

  useEffect(() => {
    if (searchTxt) {
      textHighlighter(searchTxt);
    }
  }, [searchTxt])

  return (
    <>
      <input type="text" value={searchTxt} onChange={(e) => setSearchTxt(e.target.value)} />
        {
        viewItems.map((item, index) => {
            return <div dangerouslySetInnerHTML={{ __html: item }} key={index} />
          })
        }
    </>
  )
}

export default HomePage;
