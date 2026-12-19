package com.codewalnut.product_search.dto;

import java.util.List;

public record SearchResponse(List<ProductDTO> items, int page, int size, long total, int totalpages) {
}
