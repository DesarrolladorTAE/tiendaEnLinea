import React, { Fragment, useState, useEffect } from "react";
import SEO from "../../components/seo";
import PanelCarrierCatalog from "../../wrappers/product/PanelCarrierCatalog";
import withAuth from "../../components/withAuth";
import axios from "../../axiosConfig";

const ShopGridRightSidebar = () => {
  const [carriers, setCarriers] = useState([]);

  const fetchCarriers = async () => {
    try {
      const response = await axios.get("/carriers");
      const filtered = response.data.filter(
        (carrier) =>
          carrier.Categoria &&
          carrier.Categoria.toLowerCase() === "tiempo aire"
      );
      setCarriers(filtered);
    } catch (error) {
      console.error("Error al obtener los carriers:", error);
    }
  };

  useEffect(() => {
    fetchCarriers();
  }, []);

  return (
    <Fragment>
      <SEO titleTemplate="Tiempo Aire" />
      <PanelCarrierCatalog title="Recargas" carriers={carriers} />
    </Fragment>
  );
};

export default withAuth(ShopGridRightSidebar);
