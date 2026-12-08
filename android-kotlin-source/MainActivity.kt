package com.snaxxory.pos

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            SnaxxoryPosTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = Color(0xFF0E0D0C)
                ) {
                    PosMainScreen()
                }
            }
        }
    }
}

data class MenuItemModel(
    val id: String,
    val name: String,
    val category: String,
    val price: Double,
    val emoji: String
)

@Composable
fun SnaxxoryPosTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Color(0xFFFF5722),
            background = Color(0xFF0E0D0C),
            surface = Color(0xFF181614)
        ),
        content = content
    )
}

@Composable
fun PosMainScreen() {
    var selectedTab by remember { mutableStateOf(0) }
    val menuItems = remember {
        listOf(
            MenuItemModel("1", "Smoky Chicken Boti Kabab", "Kabab", 100.0, "🍢"),
            MenuItemModel("2", "Hariyali Chicken Kabab", "Kabab", 100.0, "🌿"),
            MenuItemModel("3", "Mughlai Reshmi Kabab", "Kabab", 100.0, "✨"),
            MenuItemModel("4", "BBQ Chicken Leg (1 pcs)", "BBQ", 90.0, "🍗"),
            MenuItemModel("5", "BBQ Chicken Thai Piece", "BBQ", 90.0, "🍖"),
            MenuItemModel("6", "Smoky BBQ Full Leg", "BBQ", 170.0, "🔥"),
            MenuItemModel("7", "Naan (1 pcs)", "Sides", 20.0, "🫓"),
            MenuItemModel("8", "Pudding", "Sides", 100.0, "🍮")
        )
    }

    val cart = remember { mutableStateListOf<Pair<MenuItemModel, Int>>() }

    Column(modifier = Modifier.fillMaxSize()) {
        // Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF121110))
                .padding(16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("SNAXXORY", color = Color.White, fontWeight = FontWeight.Black, fontSize = 20.sp)
                Text("KABAB & BBQ • Kotlin POS", color = Color(0xFFFF5722), fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
            Badge(containerColor = Color(0xFF1C1916)) {
                Text("Admin: Sadiq", color = Color.White, modifier = Modifier.padding(6.dp), fontSize = 12.sp)
            }
        }

        // Content
        Box(modifier = Modifier.weight(1.0f).fillMaxWidth()) {
            when (selectedTab) {
                0 -> {
                    // POS Menu & Cart Grid
                    Row(modifier = Modifier.fillMaxSize().padding(8.dp)) {
                        // Menu list
                        LazyColumn(modifier = Modifier.weight(0.6f).fillMaxHeight().padding(4.dp)) {
                            items(menuItems) { item ->
                                Card(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 4.dp)
                                        .clickable {
                                            val existingIdx = cart.indexOfFirst { it.first.id == item.id }
                                            if (existingIdx >= 0) {
                                                val curr = cart[existingIdx]
                                                cart[existingIdx] = curr.copy(second = curr.second + 1)
                                            } else {
                                                cart.add(item to 1)
                                            }
                                        },
                                    colors = CardDefaults.cardColors(containerColor = Color(0xFF181614)),
                                    shape = RoundedCornerShape(16.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(12.dp).fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                            Text(item.emoji, fontSize = 28.sp, modifier = Modifier.padding(end = 12.dp))
                                            Column {
                                                Text(item.name, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                                Text("৳${item.price}", color = Color(0xFFFF5722), fontWeight = FontWeight.Black, fontSize = 15.sp)
                                            }
                                        }
                                        Button(
                                            onClick = {
                                                val existingIdx = cart.indexOfFirst { it.first.id == item.id }
                                                if (existingIdx >= 0) {
                                                    val curr = cart[existingIdx]
                                                    cart[existingIdx] = curr.copy(second = curr.second + 1)
                                                } else {
                                                    cart.add(item to 1)
                                                }
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF221E1A))
                                        ) {
                                            Text("+", color = Color.White, fontSize = 16.sp)
                                        }
                                    }
                                }
                            }
                        }

                        // Cart / Order Summary
                        Card(
                            modifier = Modifier.weight(0.4f).fillMaxHeight().padding(4.dp),
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF181614)),
                            shape = RoundedCornerShape(16.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp).fillMaxSize()) {
                                Text("Current Order", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                                Spacer(modifier = Modifier.height(8.dp))

                                LazyColumn(modifier = Modifier.weight(1f)) {
                                    items(cart) { (item, qty) ->
                                        Row(
                                            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween
                                        ) {
                                            Text(item.name, color = Color.LightGray, fontSize = 12.sp, modifier = Modifier.weight(1f))
                                            Text("x$qty", color = Color(0xFFFF5722), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                            Text(" ৳${item.price * qty}", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }

                                val total = cart.sumOf { it.first.price * it.second }
                                Divider(color = Color(0xFF282320), modifier = Modifier.padding(vertical = 8.dp))
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("Grand Total:", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                    Text("৳$total", color = Color(0xFFFF5722), fontWeight = FontWeight.Black, fontSize = 18.sp)
                                }

                                Spacer(modifier = Modifier.height(8.dp))
                                Button(
                                    onClick = {
                                        if (cart.isNotEmpty()) {
                                            cart.clear()
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFF5722)),
                                    shape = RoundedCornerShape(12.dp)
                                ) {
                                    Text("Complete & Print Order", color = Color.White, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
                1 -> {
                    // Orders & Kitchen Q
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("Kitchen Display & Orders Queue (Kotlin Room DB)", color = Color.Gray)
                    }
                }
                2 -> {
                    // Inventory Stock & ERP
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("Inventory & Supplier Due Management (Kotlin)", color = Color.Gray)
                    }
                }
            }
        }

        // Bottom Navigation Bar
        NavigationBar(containerColor = Color(0xFF121110)) {
            NavigationBarItem(
                selected = selectedTab == 0,
                onClick = { selectedTab = 0 },
                icon = { Text("🛒", fontSize = 18.sp) },
                label = { Text("POS") }
            )
            NavigationBarItem(
                selected = selectedTab == 1,
                onClick = { selectedTab = 1 },
                icon = { Text("📋", fontSize = 18.sp) },
                label = { Text("Orders") }
            )
            NavigationBarItem(
                selected = selectedTab == 2,
                onClick = { selectedTab = 2 },
                icon = { Text("📦", fontSize = 18.sp) },
                label = { Text("Stock") }
            )
        }
    }
}
