import React, { Fragment, useState, useEffect } from "react";
import SEO from "../../components/seo";
import { Link } from "react-router-dom";
import PanelCarrierCatalog from "../../wrappers/product/PanelCarrierCatalog";
import withAuth from "../../components/withAuth";
import axios from "../../axiosConfig";
import { Button } from "@mui/material";

const ShopGridRightSidebar = () => {
  const [carriers, setCarriers] = useState([]);

  const fetchCarriers = async () => {
    try {
      const response = await axios.get("/carriers");
      const filtered = response.data.filter(
        (carrier) =>
          carrier.Categoria &&
          carrier.Categoria.toLowerCase() === "paquetes"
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
      <SEO titleTemplate="Paquetes" />
      <PanelCarrierCatalog title="Paquetes" carriers={carriers}
        action={<Button component={Link} to="/paquetes/" size="small">Ver catálogo público</Button>} />
    </Fragment>
  );
};

export default withAuth(ShopGridRightSidebar);
