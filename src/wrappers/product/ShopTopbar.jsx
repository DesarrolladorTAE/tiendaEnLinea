import PropTypes from "prop-types";
import React, { Fragment } from "react";
import ShopTopAction from "../../components/product/ShopTopAction";

const ShopTopbar = ({
  getLayout,
  getFilterSortParams,
  productCount,
  sortedProductCount,
  categories = [],
  loadingCats = false,
  isStore464 = false,
  variantSearch = "",
  showSearch = true,
  searchField = "name",
  hideStock = false,
  showSortSelector = false,
  currentSort = "newest",
  storefrontColors = {}, storefrontTheme = {},
}) => {
  return (
    <Fragment>
      <ShopTopAction
        getLayout={getLayout}
        getFilterSortParams={getFilterSortParams}
        productCount={productCount}
        sortedProductCount={sortedProductCount}
        categories={categories}
        loadingCats={loadingCats}
        isStore464={isStore464}
        variantSearch={variantSearch}
        showSearch={showSearch}
        searchField={searchField}
        hideStock={hideStock}
        showSortSelector={showSortSelector}
        currentSort={currentSort}
        storefrontColors={storefrontColors}
        storefrontTheme={storefrontTheme}
      />
    </Fragment>
  );
};

ShopTopbar.propTypes = {
  getFilterSortParams: PropTypes.func,
  getLayout: PropTypes.func,
  productCount: PropTypes.number,
  sortedProductCount: PropTypes.number,
  categories: PropTypes.array,
  loadingCats: PropTypes.bool,
  isStore464: PropTypes.bool,
  variantSearch: PropTypes.string,
  showSearch: PropTypes.bool,
  searchField: PropTypes.string,
  hideStock: PropTypes.bool,
  showSortSelector: PropTypes.bool,
  currentSort: PropTypes.string,
  storefrontColors: PropTypes.object,
  storefrontTheme: PropTypes.object,
};

export default ShopTopbar;
