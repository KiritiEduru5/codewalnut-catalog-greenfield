
package com.codewalnut.product_search.service;

import com.codewalnut.product_search.model.Category;

import java.util.Locale;

public record SearchCriteria(
        String prefix,
        Category category,
        int page,
        int size
) {
    public static final int DEFAULT_SIZE=20;
    public static final int MAX_QUERY_LENGTH=80;
    public static final int MAX_PAGE=1000;
    public static final int MAX_SIZE=20;



    // Factory method: validates and creates SearchCriteria

    public static SearchCriteria of(
            String q,
            String category,
            Integer page,
            Integer size
    ) {
        String prefix =q ==null?"" : q.trim();
        if(prefix.length()>MAX_QUERY_LENGTH){
            throw new InvalidSearchException("q be at most " + MAX_QUERY_LENGTH +" characters");
        }
        prefix = prefix.toLowerCase(Locale.ROOT);
        int p =page ==null ? 0 : page;
        if(p < 0 || p>MAX_PAGE){
            throw new InvalidSearchException("page must between 1 and "+MAX_PAGE);
        }
        int s=size == null ? DEFAULT_SIZE : size;
        if(s<1 || s>MAX_SIZE){
            throw new InvalidSearchException(" size must be between 1 and  "+ MAX_SIZE);

        }
        return new SearchCriteria(prefix,parseCategory(category),p,s);
    }

    // Convert String category into Enum
    public static Category parseCategory(String raw) {
        String value = raw ==null ? "" : raw.trim();

        if (raw == null || raw.isBlank()) {
            return null;
        }

        try {
            return Category.valueOf(
                    value
            );
        } catch (IllegalArgumentException ex) {
            throw new InvalidSearchException(
                    "category must be one if TOOLS, OFFICES,ELECTRONIC "
            );
        }
    }
}

