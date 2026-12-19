package com.codewalnut.product_search.config;

import com.codewalnut.product_search.model.Category;
import com.codewalnut.product_search.model.Product;
import com.codewalnut.product_search.store.ProductStore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
@ConditionalOnProperty(name ="app.seed.enabled",havingValue = "true")
public class DataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    static final int GENARATED = 50_000;
    private static final int  BATCH=1_000;

    private final ProductStore store;
    public DataSeeder(ProductStore store){
        System.out.println("DataSeeded Constructor");
        this.store=store;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        System.out.println("DataSeed Run methos started");
            if(store.estimateCount()> 0){
                log.info("products collection is empty, skipping seed");
                return;
            }
            store.saveAll(fixtures());
            Category[] categories =Category.values();
            List<Product> batch=  new ArrayList<>(BATCH);
            for(int i =1 ; i<=GENARATED; i++){
                String name="Item %05d".formatted(i);
                batch.add(product("ITEM-%05d".formatted(i),name,categories[i % categories.length],500+(i%200)*25,true));
                if(batch.size() ==BATCH){
                    store.saveAll(batch);
                    batch =new ArrayList<>(BATCH);
                }
            }
            log.info("Seeded {} products ", GENARATED+fixtures().size());
    }

    private List<Product> fixtures() {
        return List.of(
                product("Fix-001", "Alpha Drill", Category.TOOLS, 1000, true),
        product("Fix-002", "Alpha Hammer", Category.TOOLS, 1500, true),
        product("Fix-003", "Alpha Screwdriver", Category.TOOLS, 750, true),
        product("Fix-004", "Beta Wrench", Category.TOOLS, 1200, true),
        product("Fix-005", "Office Chair", Category.OFFICE, 5500, true),
        product("Fix-006", "Office Desk", Category.OFFICE, 8500, true),
        product("Fix-007", "Wireless Mouse", Category.ELECTRONICS, 2500, true),
        product("Fix-008", "Laptop Keyboard", Category.ELECTRONICS, 3200, false)
        );
    }


    private static Product product(String id, String name, Category category, int priceCents, boolean active){
        return  new Product(id,name,name.toLowerCase(Locale.ROOT),category,priceCents,active);
    }
}
