package com.codewalnut.product_search.dto;

import com.codewalnut.product_search.model.Category;

public record ProductDTO(String is, String name, Category category,int priceCents) {
}
