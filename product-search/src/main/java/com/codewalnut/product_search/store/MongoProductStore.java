
package com.codewalnut.product_search.store;

import com.codewalnut.product_search.model.Product;
import com.codewalnut.product_search.service.SearchCriteria;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@ConditionalOnProperty(
        name = "app.store",
        havingValue = "mongo",
        matchIfMissing = true
)
public class MongoProductStore implements ProductStore {

    private final MongoTemplate mongo;

    public MongoProductStore(MongoTemplate mongo) {
        this.mongo = mongo;

        System.out.println(
                "Connected MongoDB Database: " + mongo.getDb().getName()
        );
    }

    @Override
    public long count(SearchCriteria c) {
        return mongo.count(
                new Query(buildCriteria(c)),
                Product.class
        );
    }

    @Override
    public List<Product> findPage(SearchCriteria c) {

        Query query = new Query(buildCriteria(c));

        // Adjust these values to match your SearchCriteria
        // pagination fields.
        query.with(Sort.by(Sort.Direction.ASC, "nameKey"));

        return mongo.find(query, Product.class);
    }

    @Override
    public long estimateCount() {
        return mongo.getCollection(
                mongo.getCollectionName(Product.class)
        ).countDocuments();
    }

    @Override
    public void saveAll(List<Product> products) {

        if (products == null || products.isEmpty()) {
            return;
        }

        mongo.insertAll(products);

    }

    static Criteria buildCriteria(SearchCriteria c) {

        Criteria criteria = Criteria.where("active").is(true);

        if (c.category() != null) {
            criteria = criteria.and("category").is(c.category());
        }

        if (c.prefix() != null && !c.prefix().isEmpty()) {
            criteria = criteria.and("nameKey")
                    .gte(c.prefix())
                    .lt(c.prefix() + "\uffff");
        }

        return criteria;
    }
}
