package com.codewalnut.product_search.store;

import com.codewalnut.product_search.model.Product;
import com.codewalnut.product_search.service.SearchCriteria;
import java.util.List;

public interface ProductStore {
    long count(SearchCriteria criteria);

    List<Product> findPage(SearchCriteria criteria);

    long estimateCount();

    void saveAll(List<Product> products);

}
