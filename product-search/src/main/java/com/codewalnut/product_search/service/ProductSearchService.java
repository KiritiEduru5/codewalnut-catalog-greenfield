package com.codewalnut.product_search.service;

import com.codewalnut.product_search.dto.ProductDTO;
import com.codewalnut.product_search.dto.SearchResponse;
import com.codewalnut.product_search.store.ProductStore;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductSearchService {
    private  final ProductStore store;

    public ProductSearchService(ProductStore store){
        this.store=store;
    }
    public SearchResponse search(SearchCriteria c){
        long total=store.count(c);

        List<ProductDTO> items= store.findPage(c)
                .stream()
                .map(p-> new ProductDTO(p.getId(),p.getName(),p.getCategory(),p.getPriceCents()))
                .toList();
        int totalPages =(int) ((total +c.size() - 1)/ c.size());
        return new SearchResponse(items,c.page(),c.size(),total,totalPages);
    }

}
