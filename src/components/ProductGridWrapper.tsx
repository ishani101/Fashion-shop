import React, { ReactElement, useCallback, useEffect, useState } from "react";
import customFetch from "../axios/custom";
import { useAppDispatch, useAppSelector } from "../hooks";
import {
  setShowingProducts,
  setTotalProducts,
} from "../features/shop/shopSlice";

/** Product Type */
type Product = {
  id: string | number;
  title: string;
  price: number;
  category?: string;
  popularity?: number;
};

type Props = {
  searchQuery?: string;
  sortCriteria?: string;
  category?: string;
  page?: number;
  limit?: number;
  children:
    | ReactElement<{ products: Product[] }>
    | ReactElement<{ products: Product[] }>[];
};

const ProductGridWrapper: React.FC<Props> = ({
  searchQuery = "",
  sortCriteria = "",
  category,
  page = 1,
  limit,
  children,
}) => {
  // State
  const [products, setProducts] = useState<Product[]>([]);
  const dispatch = useAppDispatch();

  const totalProducts = useAppSelector((state: any) => state.shop.totalProducts);

  // Fetch + filter products
  const getSearchedProducts = useCallback(
    async (query: string, sort: string, pageNo: number) => {
      try {
        const response = await customFetch("/products");
        const allProducts: Product[] = response.data ?? [];

        // Search filtering
        let searchedProducts = allProducts.filter((product: Product) =>
          product.title.toLowerCase().includes((query || "").toLowerCase())
        );

        // Category filtering
        if (category) {
          searchedProducts = searchedProducts.filter(
            (product: Product) => product.category === category
          );
        }

        // Total count update
        if (totalProducts !== searchedProducts.length) {
          dispatch(setTotalProducts(searchedProducts.length));
        }

        // Sorting
        if (sort === "price-asc") {
          searchedProducts = searchedProducts.sort(
            (a, b) => a.price - b.price
          );
        } else if (sort === "price-desc") {
          searchedProducts = searchedProducts.sort(
            (a, b) => b.price - a.price
          );
        } else if (sort === "popularity") {
          searchedProducts = searchedProducts.sort(
            (a, b) => (b.popularity ?? 0) - (a.popularity ?? 0)
          );
        }

        // Pagination / Limit
        if (limit && limit > 0) {
          const sliced = searchedProducts.slice(0, limit);
          setProducts(sliced);
          dispatch(setShowingProducts(sliced.length));
        } else if (pageNo && pageNo > 0) {
          const perPage = 9;
          const sliced = searchedProducts.slice(0, pageNo * perPage);
          setProducts(sliced);
          dispatch(setShowingProducts(sliced.length));
        } else {
          setProducts(searchedProducts);
          dispatch(setShowingProducts(searchedProducts.length));
        }
      } catch (err) {
        console.error("getSearchedProducts error:", err);
        setProducts([]);
        dispatch(setShowingProducts(0));
      }
    },
    [category, limit, totalProducts, dispatch]
  );

  // Dependency-based auto-refresh
  useEffect(() => {
    getSearchedProducts(searchQuery, sortCriteria, page);
  }, [searchQuery, sortCriteria, page, getSearchedProducts]);

  // Pass products to children
  const childrenWithProps = React.Children.map(children, (child) => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, { products });
    }
    return null;
  });

  return <>{childrenWithProps}</>;
};

export default ProductGridWrapper;
