package com.codewalnut.product_search.web;


import com.codewalnut.product_search.dto.SearchResponse;
import com.codewalnut.product_search.service.ProductSearchService;
import com.codewalnut.product_search.service.SearchCriteria;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductSearchService service;

    public ProductController(ProductSearchService service){
        this.service=service;
    }
    @RequestMapping("/search")
    public SearchResponse search(@RequestParam( required = false) String q,
                                 @RequestParam(required = false) String category,
                                 @RequestParam(required = false) Integer page,
                                 @RequestParam(required = false) Integer size){
        return service.search(SearchCriteria.of(q,category,page,size));
    }
}
