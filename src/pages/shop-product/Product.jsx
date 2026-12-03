import React from "react";
import { Fragment } from "react"; 
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { Alert, Paper, Stack } from "@mui/material";
import SEO from "../../components/seo";
import RelatedProductSlider from "../../wrappers/product/RelatedProductSlider";
import ProductDescriptionTab from "../../wrappers/product/ProductDescriptionTab";
import ProductImageDescription from "../../wrappers/product/ProductImageDescription";
import withAuth from '../../components/withAuth';

const Product = () => {
  const { id } = useParams();
  const { products } = useSelector((state) => state.product);
  const product = products.find(product => product.id === id);
  

  return (
    <Fragment>
      <SEO
        titleTemplate={product?.name || "Detalle del producto"}
        description={product?.shortDescription || "Consulta los detalles del producto en TeLoRecargo."}
      />

      {product ? (
        <Stack spacing={2}>
          <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, md: 2 } }}>
            <ProductImageDescription product={product} />
            <ProductDescriptionTab productFullDesc={product.fullDescription} />
          </Paper>
          {product.category?.length > 0 && (
            <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, md: 2 } }}>
              <RelatedProductSlider category={product.category[0]} />
            </Paper>
          )}
        </Stack>
      ) : <Alert severity="info">Este producto no está disponible.</Alert>}
    </Fragment>
  );
};

export default withAuth(Product);
